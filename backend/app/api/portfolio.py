"""Portfolio endpoints.

Fase 3 (M17): these used to return FIXED demo figures ($20 / 0.00)
regardless of what the paper trader actually did — honest labels, but
numbers that never moved. Now they are computed from the real paper
rows (Order/Fill/Trade, mode='paper'):
- equity = initial capital + realized PnL of closed paper trades.
- available = equity - cost basis of open paper trades.
- realized = sum of closed paper PnL; fees = sum of paper fill fees.
- unrealized = open positions marked at the latest stored candle close
  for their symbol (DB only, no network); when no candle exists for a
  symbol, that position marks at its entry price (unrealized 0 for it)
  — a stated convention, never an invented price.
- max_drawdown = worst peak-to-trough of the closed-trade equity curve.
demo=False now: these ARE the paper portfolio figures (paper is still
not real money — the mode is paper, and the simulation labels elsewhere
stay). With no paper trades at all, the figures equal the starting
capital with zero PnL — which is the true paper state, not a placeholder.
"""
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.core.security import get_current_user
from app.core.perfiles import require_modulo
from app.database import get_db
from app.models.tables import Fill, MarketCandle, Order, Trade, User
from app.schemas.api import BalancesResponse, PerformanceResponse, utc_now_iso

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"], dependencies=[Depends(require_modulo("invertir"))])


def _paper_stats(db: Session) -> dict:
    capital = Decimal(str(settings.initial_capital_usd))
    realized = (
        db.query(func.coalesce(func.sum(Trade.pnl_net), 0))
        .join(Order, Trade.order_id == Order.id)
        .filter(Order.mode == "paper", Trade.closed_at.isnot(None))
        .scalar()
    )
    realized = Decimal(str(realized or 0))
    fees = (
        db.query(func.coalesce(func.sum(Fill.fee), 0))
        .join(Order, Fill.order_id == Order.id)
        .filter(Order.mode == "paper")
        .scalar()
    )
    fees = Decimal(str(fees or 0))
    open_trades = (
        db.query(Trade)
        .join(Order, Trade.order_id == Order.id)
        .filter(Order.mode == "paper", Trade.closed_at.is_(None))
        .all()
    )
    # Cost basis + unrealized per open trade, from stored candles.
    # Optimización 2026-12-09: antes esto era N+1 — una consulta de
    # fills y otra de vela por cada operación abierta (2N consultas; el
    # dashboard llamaba a _paper_stats dos veces, así que eran 4N).
    # Ahora son dos consultas por lotes: todos los fills de las órdenes
    # abiertas en una sola (IN) y la última vela de cada símbolo en
    # otra; la semántica es idéntica (misma vela más reciente por
    # símbolo, sin filtro de timeframe, como antes).
    open_cost = Decimal("0")
    unrealized = Decimal("0")
    open_ids = [t.order_id for t in open_trades if t.order_id is not None]
    fills_by_order: dict[int, list[Fill]] = {}
    if open_ids:
        for f in db.query(Fill).filter(Fill.order_id.in_(open_ids)).all():
            fills_by_order.setdefault(f.order_id, []).append(f)
    symbols = {t.symbol for t in open_trades}
    mark_by_symbol: dict[str, Decimal] = {}
    if symbols:
        # Última vela por símbolo con dos consultas acotadas
        # (2026-12-10): antes se cargaban TODAS las velas de los
        # símbolos abiertos (miles de filas con el historial
        # acumulado) para quedarse con la más reciente de cada uno;
        # ahora primero se pide el open_time máximo por símbolo
        # (GROUP BY) y luego solo las velas en esos instantes — como
        # mucho una por símbolo y timeframe. Misma semántica (última
        # vela por símbolo, sin filtro de timeframe); el desempate
        # entre timeframes con el mismo open_time es determinista
        # (timeframe, id) en vez de arbitrario como antes.
        latest_times = {
            row[0]: row[1]
            for row in db.query(
                MarketCandle.symbol, func.max(MarketCandle.open_time_utc)
            )
            .filter(MarketCandle.symbol.in_(symbols))
            .group_by(MarketCandle.symbol)
            .all()
        }
        if latest_times:
            for candle in (
                db.query(MarketCandle)
                .filter(
                    MarketCandle.symbol.in_(symbols),
                    MarketCandle.open_time_utc.in_(set(latest_times.values())),
                )
                .order_by(
                    MarketCandle.symbol,
                    MarketCandle.open_time_utc.desc(),
                    MarketCandle.timeframe,
                    MarketCandle.id,
                )
                .all()
            ):
                # Primera fila por símbolo = la más reciente (orden DESC).
                if candle.symbol not in mark_by_symbol:
                    mark_by_symbol[candle.symbol] = Decimal(str(candle.close))
    for trade in open_trades:
        fills = fills_by_order.get(trade.order_id, []) if trade.order_id is not None else []
        qty = sum((f.quantity for f in fills), Decimal("0"))
        entry = trade.entry_price or Decimal("0")
        open_cost += entry * qty
        mark = mark_by_symbol.get(trade.symbol, entry)
        unrealized += (mark - entry) * qty
    # Drawdown from the closed-trade equity curve, in close order.
    closed = (
        db.query(Trade)
        .join(Order, Trade.order_id == Order.id)
        .filter(Order.mode == "paper", Trade.closed_at.isnot(None))
        .order_by(Trade.closed_at.asc())
        .all()
    )
    equity_curve = capital
    peak = capital
    max_dd = Decimal("0")
    for trade in closed:
        equity_curve += trade.pnl_net or Decimal("0")
        peak = max(peak, equity_curve)
        if peak > 0:
            dd = (peak - equity_curve) / peak * Decimal("100")
            max_dd = max(max_dd, dd)
    equity = capital + realized
    return {
        "equity": equity,
        "available": equity - open_cost,
        "realized": realized,
        "unrealized": unrealized,
        "max_drawdown": max_dd,
        "fees": fees,
    }


@router.get("/balances", response_model=BalancesResponse)
def balances(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _balances_from_stats(_paper_stats(db))


def _balances_from_stats(stats: dict) -> BalancesResponse:
    """Balances a partir de unas estadísticas ya calculadas (2026-12-09):
    el dashboard compone balances + performance y antes calculaba
    _paper_stats dos veces; ahora lo calcula una sola vez y construye
    ambas respuestas desde el mismo dict. La respuesta es idéntica."""
    return BalancesResponse(
        equity_usd=str(stats["equity"]),
        available_usd=str(stats["available"]),
        demo=False,
        as_of_utc=utc_now_iso(),
    )


@router.get("/performance", response_model=PerformanceResponse)
def performance(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _performance_from_stats(_paper_stats(db))


def _performance_from_stats(stats: dict) -> PerformanceResponse:
    """Performance a partir de unas estadísticas ya calculadas (ídem)."""
    return PerformanceResponse(
        realized_pnl_usd=str(stats["realized"]),
        unrealized_pnl_usd=str(stats["unrealized"]),
        max_drawdown_pct=str(stats["max_drawdown"]),
        fees_paid_usd=str(stats["fees"]),
        demo=False,
        as_of_utc=utc_now_iso(),
    )
