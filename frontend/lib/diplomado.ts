// Diplomado de Inteligencia Artificial (2026-12-14, orden de Rubén):
// contenido 100% original de Grow Business Platform. La estructura
// curricular sigue los temas que cubren los diplomados de IA en
// general (fundamentos, ML, deep learning, NLP/LLMs, IA generativa,
// agentes, IA aplicada a negocios, ética y proyecto final), pero
// cada lección está escrita aquí: no se copia texto de ninguna
// academia. Los videos son enlaces reales verificados en vivo el
// 2026-12-14 (YouTube oEmbed 200 + páginas oficiales 200).
//
// Honestidad: al completar se emite un CERTIFICADO DE FINALIZACIÓN
// de Grow Business Platform. No es un título acreditado ni oficial,
// y no promete empleo ni ingresos. El precio vive en un solo lugar:
// la semilla del backend (DIPLOMADO_PRICE_USD en academy.py), que el
// admin puede cambiar desde la API; esta lib no fija precio.

export interface DiplomadoVideo {
  titulo: string;
  url: string;
  fuente: string;
}

export interface DiplomadoLeccion {
  id: string;
  minutos: number; // estimación de estudio: lectura + video + reto
  videos: DiplomadoVideo[];
  es: LeccionTexto;
  en: LeccionTexto;
}

export interface LeccionTexto {
  titulo: string;
  objetivo: string;
  conceptos: string[];
  estrategia: string;
  reto: string;
}

export interface DiplomadoModulo {
  id: string;
  es: { titulo: string; descripcion: string };
  en: { titulo: string; descripcion: string };
  lecciones: DiplomadoLeccion[];
}

const V = {
  rubenPlaylist: {
    titulo: "Inteligencia Artificial 2027 (playlist de Rubén)",
    url: "https://www.youtube.com/playlist?list=PLZKFza-SezcM",
    fuente: "@rubenpromkt en YouTube",
  },
  elementsOfAi: {
    titulo: "Elements of AI — curso gratuito",
    url: "https://www.elementsofai.com/",
    fuente: "University of Helsinki / MinnaLearn",
  },
  nn1: {
    titulo: "But what is a neural network? | Deep learning chapter 1",
    url: "https://www.youtube.com/watch?v=aircAruvnKk",
    fuente: "3Blue1Brown en YouTube",
  },
  nn2: {
    titulo: "Gradient descent, how neural networks learn | Deep Learning Chapter 2",
    url: "https://www.youtube.com/watch?v=IHZwWFHWa-w",
    fuente: "3Blue1Brown en YouTube",
  },
  nn3: {
    titulo: "Backpropagation, intuitively | Deep Learning Chapter 3",
    url: "https://www.youtube.com/watch?v=Ilg3gGewQ5U",
    fuente: "3Blue1Brown en YouTube",
  },
  nn4: {
    titulo: "Backpropagation calculus | Deep Learning Chapter 4",
    url: "https://www.youtube.com/watch?v=tIeHLnjs5U8",
    fuente: "3Blue1Brown en YouTube",
  },
  transformers: {
    titulo: "Transformers, the tech behind LLMs | Deep Learning Chapter 5",
    url: "https://www.youtube.com/watch?v=wjZofJX0v4M",
    fuente: "3Blue1Brown en YouTube",
  },
  attention: {
    titulo: "Attention in transformers, step-by-step | Deep Learning Chapter 6",
    url: "https://www.youtube.com/watch?v=eMlx5fFNoYc",
    fuente: "3Blue1Brown en YouTube",
  },
  llmBrief: {
    titulo: "Large Language Models explained briefly",
    url: "https://www.youtube.com/watch?v=LPZh9BOjkQs",
    fuente: "3Blue1Brown en YouTube",
  },
  mlGentle: {
    titulo: "A Gentle Introduction to Machine Learning",
    url: "https://www.youtube.com/watch?v=Gv9_4yMHFhI",
    fuente: "StatQuest en YouTube",
  },
  mlPython: {
    titulo: "Python Machine Learning Tutorial (Data Science)",
    url: "https://www.youtube.com/watch?v=7eh4d6sabA0",
    fuente: "Programming with Mosh en YouTube",
  },
  googleMlcc: {
    titulo: "Machine Learning Crash Course (gratuito)",
    url: "https://developers.google.com/machine-learning/crash-course",
    fuente: "Google for Developers",
  },
  msAiBeginners: {
    titulo: "AI for Beginners — currículo gratuito",
    url: "https://github.com/microsoft/AI-For-Beginners",
    fuente: "Microsoft en GitHub",
  },
  msLearnAi: {
    titulo: "Get started with artificial intelligence on Azure",
    url: "https://learn.microsoft.com/en-us/training/paths/get-started-with-artificial-intelligence-on-azure/",
    fuente: "Microsoft Learn",
  },
} satisfies Record<string, DiplomadoVideo>;

export const DIPLOMADO_MODULOS: DiplomadoModulo[] = [
  {
    id: "fundamentos",
    es: {
      titulo: "Módulo 1 · Fundamentos de la Inteligencia Artificial",
      descripcion: "Qué es la IA, cómo evolucionó y cómo distinguir sus enfoques para usarla con criterio.",
    },
    en: {
      titulo: "Module 1 · Foundations of Artificial Intelligence",
      descripcion: "What AI is, how it evolved, and how to tell its approaches apart so you can use it with judgment.",
    },
    lecciones: [
      {
        id: "f1-que-es-ia",
        minutos: 30,
        videos: [V.elementsOfAi, V.rubenPlaylist],
        es: {
          titulo: "Qué es la inteligencia artificial (y qué no es)",
          objetivo: "Definir la IA en términos prácticos y separar el concepto real del ruido comercial.",
          conceptos: [
            "IA es software que realiza tareas que antes requerían juicio humano: percibir, predecir, generar, decidir.",
            "IA estrecha vs. general: hoy todo lo que usas es IA estrecha, especializada en tareas concretas.",
            "Un modelo no 'entiende' como una persona: detecta patrones estadísticos en datos.",
            "Automatización ≠ IA: una regla fija automatiza; la IA aprende o infiere desde datos.",
          ],
          estrategia: "Antes de adoptar cualquier herramienta 'con IA', pregúntate: ¿qué tarea concreta hace, con qué datos, y cómo mido si lo hace bien? Si no puedes responder, es humo.",
          reto: "Lista 5 tareas de tu negocio o trabajo y clasifica cada una: ¿regla fija, IA estrecha o juicio humano? Justifica en una línea cada una.",
        },
        en: {
          titulo: "What artificial intelligence is (and what it is not)",
          objetivo: "Define AI in practical terms and separate the real concept from commercial noise.",
          conceptos: [
            "AI is software that performs tasks that used to require human judgment: perceiving, predicting, generating, deciding.",
            "Narrow vs. general AI: everything you use today is narrow AI, specialized in concrete tasks.",
            "A model does not 'understand' like a person: it detects statistical patterns in data.",
            "Automation ≠ AI: a fixed rule automates; AI learns or infers from data.",
          ],
          estrategia: "Before adopting any 'AI-powered' tool, ask: what concrete task does it do, with what data, and how do I measure whether it does it well? If you cannot answer, it is hype.",
          reto: "List 5 tasks from your business or job and classify each one: fixed rule, narrow AI, or human judgment? Justify each in one line.",
        },
      },
      {
        id: "f2-historia",
        minutos: 25,
        videos: [V.rubenPlaylist],
        es: {
          titulo: "Breve historia: de las reglas a los modelos generativos",
          objetivo: "Entender las tres olas de la IA para anticipar qué viene y no comprar modas.",
          conceptos: [
            "Ola simbólica: sistemas expertos con reglas escritas a mano; frágiles fuera de su dominio.",
            "Ola estadística: machine learning con datos; el rendimiento depende de la calidad del dato.",
            "Ola profunda/generativa: redes enormes entrenadas con cómputo masivo; los LLM cambian la interfaz a lenguaje natural.",
            "Cada ola dejó herramientas útiles: las reglas siguen vivas dentro de los sistemas modernos.",
          ],
          estrategia: "Combina olas: usa reglas para lo que debe ser exacto (precios, políticas) y modelos para lo que es probabilístico (redactar, clasificar, resumir).",
          reto: "Elige un proceso tuyo y dibuja qué parte resolverías con reglas y qué parte con un modelo. Escribe el porqué de cada parte.",
        },
        en: {
          titulo: "A brief history: from rules to generative models",
          objetivo: "Understand the three waves of AI so you can anticipate what is next instead of buying fads.",
          conceptos: [
            "Symbolic wave: expert systems with hand-written rules; fragile outside their domain.",
            "Statistical wave: machine learning with data; performance depends on data quality.",
            "Deep/generative wave: huge networks trained with massive compute; LLMs changed the interface to natural language.",
            "Each wave left useful tools: rules are still alive inside modern systems.",
          ],
          estrategia: "Combine waves: use rules for what must be exact (prices, policies) and models for what is probabilistic (drafting, classifying, summarizing).",
          reto: "Pick one of your processes and sketch which part you would solve with rules and which with a model. Write the why for each part.",
        },
      },
      {
        id: "f3-mapa",
        minutos: 30,
        videos: [V.msAiBeginners],
        es: {
          titulo: "El mapa de la IA: subcampos y cuándo usar cada uno",
          objetivo: "Ubicar ML, deep learning, NLP, visión, IA generativa y agentes en un solo mapa mental.",
          conceptos: [
            "Machine learning: aprender patrones de datos tabulares o históricos (predicción, clasificación).",
            "Deep learning: redes neuronales profundas para texto, imagen, audio y video.",
            "NLP/LLM: lenguaje; visión por computadora: imágenes; voz: reconocimiento y síntesis.",
            "Agentes: modelos que planifican y ejecutan pasos con herramientas, no solo responden.",
          ],
          estrategia: "Parte del tipo de dato y de la decisión: ¿texto, imagen, números, acciones? El subcampo correcto se elige por el dato de entrada y la salida que necesitas.",
          reto: "Toma 3 problemas reales (uno de texto, uno de imagen, uno de números) y asigna el subcampo que usarías y la salida esperada.",
        },
        en: {
          titulo: "The AI map: subfields and when to use each one",
          objetivo: "Place ML, deep learning, NLP, vision, generative AI, and agents on a single mental map.",
          conceptos: [
            "Machine learning: learning patterns from tabular or historical data (prediction, classification).",
            "Deep learning: deep neural networks for text, image, audio, and video.",
            "NLP/LLM: language; computer vision: images; speech: recognition and synthesis.",
            "Agents: models that plan and execute steps with tools, not just answer.",
          ],
          estrategia: "Start from the data type and the decision: text, image, numbers, actions? The right subfield is chosen by the input data and the output you need.",
          reto: "Take 3 real problems (one text, one image, one numbers) and assign the subfield you would use and the expected output.",
        },
      },
      {
        id: "f4-datos",
        minutos: 30,
        videos: [V.googleMlcc],
        es: {
          titulo: "Datos: el combustible (y el límite) de todo modelo",
          objetivo: "Comprender por qué la calidad, cantidad y representatividad del dato mandan sobre el algoritmo.",
          conceptos: [
            "Entrenamiento, validación y prueba: tres conjuntos con roles distintos; mezclarlos infla resultados.",
            "Sesgo de datos: si el histórico está torcido, el modelo aprende el torcido.",
            "Etiquetado: muchos problemas reales son problemas de etiquetas, no de algoritmos.",
            "Datos propios vs. modelos ajenos: tu ventaja suele estar en tus datos, no en el modelo.",
          ],
          estrategia: "Antes de buscar 'el mejor modelo', audita tus datos: ¿están completos, actualizados, con la respuesta correcta registrada? Una hora de limpieza vale más que diez de ajuste.",
          reto: "Elige una hoja de cálculo o registro de tu negocio y anota 3 problemas de calidad de datos que impedirían entrenar algo útil con ella.",
        },
        en: {
          titulo: "Data: the fuel (and the limit) of every model",
          objetivo: "Understand why data quality, quantity, and representativeness matter more than the algorithm.",
          conceptos: [
            "Training, validation, and test: three sets with distinct roles; mixing them inflates results.",
            "Data bias: if the history is skewed, the model learns the skew.",
            "Labeling: many real problems are labeling problems, not algorithm problems.",
            "Your data vs. someone else's model: your advantage usually lives in your data, not the model.",
          ],
          estrategia: "Before hunting for 'the best model', audit your data: complete, current, with the right answer recorded? One hour of cleaning beats ten hours of tuning.",
          reto: "Pick a spreadsheet or record from your business and note 3 data-quality problems that would stop you from training anything useful with it.",
        },
      },
    ],
  },
  {
    id: "machine-learning",
    es: {
      titulo: "Módulo 2 · Machine Learning aplicado",
      descripcion: "Cómo aprenden las máquinas de los datos: tipos de aprendizaje, evaluación honesta y un primer modelo práctico.",
    },
    en: {
      titulo: "Module 2 · Applied Machine Learning",
      descripcion: "How machines learn from data: types of learning, honest evaluation, and a first practical model.",
    },
    lecciones: [
      {
        id: "ml1-tipos",
        minutos: 30,
        videos: [V.mlGentle, V.googleMlcc],
        es: {
          titulo: "Tipos de aprendizaje: supervisado, no supervisado y por refuerzo",
          objetivo: "Distinguir los tres grandes tipos de aprendizaje y reconocerlos en productos reales.",
          conceptos: [
            "Supervisado: ejemplos con respuesta conocida (clasificación y regresión).",
            "No supervisado: descubrir estructura sin respuestas (agrupar clientes, detectar anomalías).",
            "Por refuerzo: aprender por recompensas y castigos en un entorno (juegos, robótica, optimización).",
            "La mayoría del valor empresarial hoy viene del supervisado con buenos datos etiquetados.",
          ],
          estrategia: "Formula tu problema como una pregunta con respuesta verificable: '¿este cliente comprará?' es supervisado; '¿qué grupos hay?' es no supervisado.",
          reto: "Escribe 3 preguntas de tu negocio y clasifícalas por tipo de aprendizaje, indicando qué sería la 'respuesta' en cada una.",
        },
        en: {
          titulo: "Types of learning: supervised, unsupervised, and reinforcement",
          objetivo: "Tell the three major types of learning apart and recognize them in real products.",
          conceptos: [
            "Supervised: examples with a known answer (classification and regression).",
            "Unsupervised: discovering structure without answers (grouping customers, detecting anomalies).",
            "Reinforcement: learning from rewards and penalties in an environment (games, robotics, optimization).",
            "Most business value today comes from supervised learning with well-labeled data.",
          ],
          estrategia: "Phrase your problem as a question with a verifiable answer: 'will this customer buy?' is supervised; 'what groups exist?' is unsupervised.",
          reto: "Write 3 questions from your business and classify them by learning type, stating what the 'answer' would be in each.",
        },
      },
      {
        id: "ml2-algoritmos",
        minutos: 35,
        videos: [V.mlGentle],
        es: {
          titulo: "Algoritmos esenciales sin humo: regresión, árboles y vecinos",
          objetivo: "Entender qué hace cada familia de algoritmos y cuándo basta lo simple.",
          conceptos: [
            "Regresión lineal/logística: líneas y probabilidades; interpretable y rápida.",
            "Árboles y bosques: decisiones por umbrales; capturan interacciones sin mucha preparación.",
            "k-NN: 'parecido a' como predicción; simple, pero lento con muchos datos.",
            "Lo simple bien evaluado suele ganar a lo complejo mal evaluado.",
          ],
          estrategia: "Empieza siempre con la línea base más simple (promedio, regresión) y exige que todo modelo complejo la supere en datos que nunca vio.",
          reto: "Con una tabla pequeña (ventas por día, por ejemplo), calcula el promedio como predicción y anota cuánto se equivoca en los últimos 7 días.",
        },
        en: {
          titulo: "Essential algorithms without hype: regression, trees, and neighbors",
          objetivo: "Understand what each algorithm family does and when simple is enough.",
          conceptos: [
            "Linear/logistic regression: lines and probabilities; interpretable and fast.",
            "Trees and forests: threshold decisions; they capture interactions with little preparation.",
            "k-NN: 'similar to' as prediction; simple, but slow with lots of data.",
            "Simple and well evaluated usually beats complex and poorly evaluated.",
          ],
          estrategia: "Always start with the simplest baseline (average, regression) and require every complex model to beat it on data it has never seen.",
          reto: "With a small table (daily sales, for example), compute the average as a prediction and note how wrong it is over the last 7 days.",
        },
      },
      {
        id: "ml3-evaluacion",
        minutos: 35,
        videos: [V.googleMlcc],
        es: {
          titulo: "Evaluación honesta: métricas, sobreajuste y validación",
          objetivo: "Medir un modelo sin engañarte: métricas según el costo del error y control del sobreajuste.",
          conceptos: [
            "Precisión, exhaustividad (recall) y F1: cada métrica castiga un error distinto.",
            "Sobreajuste: memorizar el entrenamiento y fallar en lo nuevo; se detecta con datos apartados.",
            "Validación cruzada: rotar qué parte es examen para estimar mejor el rendimiento real.",
            "El costo del error manda: un falso positivo no cuesta lo mismo en spam que en fraude.",
          ],
          estrategia: "Define antes de entrenar: ¿qué error es más caro en mi caso? Elige la métrica que lo castiga y fija el umbral con ese costo, no por costumbre.",
          reto: "Para un caso tuyo (p. ej., detectar clientes que no pagarán), escribe qué cuesta un falso positivo y qué cuesta un falso negativo, en dinero o tiempo.",
        },
        en: {
          titulo: "Honest evaluation: metrics, overfitting, and validation",
          objetivo: "Measure a model without fooling yourself: metrics driven by error cost and overfitting control.",
          conceptos: [
            "Precision, recall, and F1: each metric punishes a different error.",
            "Overfitting: memorizing training and failing on the new; detected with held-out data.",
            "Cross-validation: rotating which part is the exam to estimate real performance better.",
            "Error cost rules: a false positive does not cost the same in spam as in fraud.",
          ],
          estrategia: "Decide before training: which error is more expensive in my case? Pick the metric that punishes it and set the threshold by that cost, not by habit.",
          reto: "For one of your cases (e.g., detecting customers who will not pay), write what a false positive costs and what a false negative costs, in money or time.",
        },
      },
      {
        id: "ml4-practica",
        minutos: 40,
        videos: [V.mlPython, V.msAiBeginners],
        es: {
          titulo: "Tu primer modelo: del dato a la predicción paso a paso",
          objetivo: "Recorrer el flujo completo de un proyecto ML pequeño y reproducible.",
          conceptos: [
            "Flujo: pregunta → datos → limpieza → línea base → modelo → evaluación → decisión.",
            "Variables (features): lo que el modelo puede ver en el momento de predecir, ni más ni menos.",
            "Fuga de datos (leakage): usar información del futuro infla métricas y rompe en producción.",
            "Reproducibilidad: semillas, versiones y registro de experimentos desde el día uno.",
          ],
          estrategia: "Trabaja en iteraciones cortas con un cuaderno: cada experimento cambia una sola cosa y anota el resultado en una tabla simple.",
          reto: "Completa el tutorial de ML en Python del video y anota: qué predice, con qué datos y qué métrica reporta. ¿Qué cambiarías para tu negocio?",
        },
        en: {
          titulo: "Your first model: from data to prediction step by step",
          objetivo: "Walk the full flow of a small, reproducible ML project.",
          conceptos: [
            "Flow: question → data → cleaning → baseline → model → evaluation → decision.",
            "Features: what the model may see at prediction time, no more, no less.",
            "Data leakage: using future information inflates metrics and breaks in production.",
            "Reproducibility: seeds, versions, and an experiment log from day one.",
          ],
          estrategia: "Work in short iterations with a notebook: each experiment changes one thing and logs the result in a simple table.",
          reto: "Complete the Python ML tutorial in the video and note: what it predicts, with what data, and what metric it reports. What would you change for your business?",
        },
      },
    ],
  },
  {
    id: "deep-learning",
    es: {
      titulo: "Módulo 3 · Deep Learning y redes neuronales",
      descripcion: "Cómo funcionan las redes neuronales por dentro: neuronas, descenso de gradiente, retropropagación y arquitecturas.",
    },
    en: {
      titulo: "Module 3 · Deep Learning and Neural Networks",
      descripcion: "How neural networks work inside: neurons, gradient descent, backpropagation, and architectures.",
    },
    lecciones: [
      {
        id: "dl1-neuronas",
        minutos: 35,
        videos: [V.nn1],
        es: {
          titulo: "Neuronas y capas: qué calcula realmente una red",
          objetivo: "Ver una red neuronal como una función ajustable de muchas perillas, no como un cerebro mágico.",
          conceptos: [
            "Neurona: suma ponderada de entradas + sesgo + función de activación.",
            "Capas ocultas: combinaciones que construyen rasgos cada vez más abstractos.",
            "Pesos y sesgos son los parámetros que el entrenamiento ajusta.",
            "La salida final se interpreta según la tarea: probabilidad, clase o número.",
          ],
          estrategia: "Cuando evalúes una red, pregunta por su tamaño y sus datos: capacidad sin datos = memorización; datos sin capacidad = techo bajo.",
          reto: "Mira el video y explica con tus palabras, en 5 líneas, qué hace una neurona y por qué hacen falta capas ocultas.",
        },
        en: {
          titulo: "Neurons and layers: what a network actually computes",
          objetivo: "See a neural network as an adjustable function with many knobs, not a magic brain.",
          conceptos: [
            "Neuron: weighted sum of inputs + bias + activation function.",
            "Hidden layers: combinations that build increasingly abstract features.",
            "Weights and biases are the parameters training adjusts.",
            "The final output is read according to the task: probability, class, or number.",
          ],
          estrategia: "When you evaluate a network, ask about its size and its data: capacity without data = memorization; data without capacity = a low ceiling.",
          reto: "Watch the video and explain in your own words, in 5 lines, what a neuron does and why hidden layers are needed.",
        },
      },
      {
        id: "dl2-gradiente",
        minutos: 35,
        videos: [V.nn2],
        es: {
          titulo: "Descenso de gradiente: cómo aprende una red",
          objetivo: "Comprender la función de pérdida y el ajuste paso a paso de los pesos.",
          conceptos: [
            "Función de pérdida: un número que resume qué tan mal lo está haciendo la red.",
            "Gradiente: la dirección en la que la pérdida crece; se avanza en contra.",
            "Tasa de aprendizaje: pasos grandes oscilan, pasos pequeños tardan; se ajusta con práctica.",
            "Épocas y lotes: ver los datos varias veces en grupos para estimar el gradiente.",
          ],
          estrategia: "Si un entrenamiento 'no aprende', revisa en orden: datos y etiquetas, tasa de aprendizaje, arquitectura. Casi nunca es 'falta de magia'.",
          reto: "Dibuja una curva de pérdida imaginaria de un entrenamiento sano y otra de uno que diverge; anota qué cambiarías en el segundo.",
        },
        en: {
          titulo: "Gradient descent: how a network learns",
          objetivo: "Understand the loss function and the step-by-step adjustment of weights.",
          conceptos: [
            "Loss function: one number summarizing how badly the network is doing.",
            "Gradient: the direction in which loss grows; you move against it.",
            "Learning rate: big steps oscillate, small steps crawl; tuned with practice.",
            "Epochs and batches: seeing the data several times in groups to estimate the gradient.",
          ],
          estrategia: "If a training run 'does not learn', check in order: data and labels, learning rate, architecture. It is almost never 'missing magic'.",
          reto: "Sketch an imaginary loss curve for a healthy run and one for a diverging run; note what you would change in the second.",
        },
      },
      {
        id: "dl3-backprop",
        minutos: 40,
        videos: [V.nn3, V.nn4],
        es: {
          titulo: "Retropropagación: repartir la culpa del error",
          objetivo: "Entender cómo cada peso recibe su parte de responsabilidad en el error final.",
          conceptos: [
            "Regla de la cadena: el error se propaga hacia atrás multiplicando derivadas locales.",
            "Cada peso se ajusta en proporción a su influencia en la salida.",
            "Problemas clásicos: gradientes que se desvanecen o explotan en redes profundas.",
            "Las conexiones residuales y la normalización ayudaron a entrenar redes muy profundas.",
          ],
          estrategia: "No necesitas derivar a mano para usar redes, pero sí entender que el aprendizaje es local y gradual: por eso los datos mal etiquetados envenenan todo.",
          reto: "Explica en un párrafo, sin fórmulas, cómo 'sabe' un peso de la primera capa que debe cambiar.",
        },
        en: {
          titulo: "Backpropagation: sharing the blame for the error",
          objetivo: "Understand how each weight receives its share of responsibility for the final error.",
          conceptos: [
            "Chain rule: the error propagates backward multiplying local derivatives.",
            "Each weight adjusts in proportion to its influence on the output.",
            "Classic problems: gradients that vanish or explode in deep networks.",
            "Residual connections and normalization made very deep networks trainable.",
          ],
          estrategia: "You do not need to derive by hand to use networks, but you do need to grasp that learning is local and gradual: that is why mislabeled data poisons everything.",
          reto: "Explain in one paragraph, without formulas, how a first-layer weight 'knows' it should change.",
        },
      },
      {
        id: "dl4-arquitecturas",
        minutos: 35,
        videos: [V.msAiBeginners],
        es: {
          titulo: "Arquitecturas: CNN, RNN y Transformers en una página",
          objetivo: "Reconocer qué arquitectura encaja con cada tipo de dato y por qué ganaron los Transformers.",
          conceptos: [
            "CNN: filtros que detectan patrones locales; dominan la visión clásica.",
            "RNN/LSTM: memoria secuencial; hoy relegadas por su lentitud en paralelo.",
            "Transformer: atención sobre toda la secuencia a la vez; base de los LLM modernos.",
            "Transfer learning: reutilizar un modelo preentrenado y ajustarlo con pocos datos propios.",
          ],
          estrategia: "Casi nunca entrenes desde cero: parte de un modelo preentrenado y ajusta. Tu presupuesto rinde 10× más en datos y evaluación que en cómputo.",
          reto: "Para 3 tareas (clasificar fotos de productos, resumir reseñas, predecir ventas), elige arquitectura y justifica en 2 líneas cada una.",
        },
        en: {
          titulo: "Architectures: CNNs, RNNs, and Transformers on one page",
          objetivo: "Recognize which architecture fits each data type and why Transformers won.",
          conceptos: [
            "CNN: filters that detect local patterns; they dominate classic vision.",
            "RNN/LSTM: sequential memory; now sidelined by their slow parallelism.",
            "Transformer: attention over the whole sequence at once; the base of modern LLMs.",
            "Transfer learning: reusing a pretrained model and fine-tuning it with a little of your own data.",
          ],
          estrategia: "Almost never train from scratch: start from a pretrained model and fine-tune. Your budget returns 10× more in data and evaluation than in compute.",
          reto: "For 3 tasks (classifying product photos, summarizing reviews, forecasting sales), pick an architecture and justify each in 2 lines.",
        },
      },
    ],
  },
  {
    id: "nlp-llm-generativa",
    es: {
      titulo: "Módulo 4 · NLP, LLMs e IA generativa",
      descripcion: "Cómo funcionan los modelos de lenguaje, cómo darles instrucciones que funcionen y cómo generar contenido con control.",
    },
    en: {
      titulo: "Module 4 · NLP, LLMs, and Generative AI",
      descripcion: "How language models work, how to instruct them so they perform, and how to generate content with control.",
    },
    lecciones: [
      {
        id: "nlp1-tokens",
        minutos: 30,
        videos: [V.llmBrief],
        es: {
          titulo: "Tokens, contexto y probabilidad: la materia prima del LLM",
          objetivo: "Entender qué ve realmente un modelo de lenguaje cuando le escribes.",
          conceptos: [
            "Token: fragmento de texto (parte de palabra, signo); el modelo lee y predice tokens.",
            "Ventana de contexto: todo lo que el modelo puede 'ver' a la vez; fuera de ahí, no existe.",
            "El LLM predice el siguiente token más probable: por eso suena fluido y a veces inventa.",
            "Temperatura: controla cuánto se arriesga al elegir; baja = predecible, alta = variado.",
          ],
          estrategia: "Escribe pensando en tokens: instrucciones cortas y claras, ejemplos dentro del contexto, y temperatura baja para tareas exactas (datos, formatos).",
          reto: "Pide a un modelo la misma tarea con temperatura baja y alta (si tu herramienta lo permite) y compara: ¿cuál sirve para un reporte y cuál para ideas?",
        },
        en: {
          titulo: "Tokens, context, and probability: the LLM's raw material",
          objetivo: "Understand what a language model actually sees when you write to it.",
          conceptos: [
            "Token: a text fragment (word part, punctuation); the model reads and predicts tokens.",
            "Context window: everything the model can 'see' at once; outside it, nothing exists.",
            "The LLM predicts the most probable next token: that is why it sounds fluent and sometimes invents.",
            "Temperature: controls how much risk it takes when choosing; low = predictable, high = varied.",
          ],
          estrategia: "Write thinking in tokens: short, clear instructions, examples inside the context, and low temperature for exact tasks (data, formats).",
          reto: "Ask a model the same task at low and high temperature (if your tool allows it) and compare: which fits a report and which fits brainstorming?",
        },
      },
      {
        id: "nlp2-transformers",
        minutos: 40,
        videos: [V.transformers, V.attention],
        es: {
          titulo: "Atención y Transformers: por qué el contexto manda",
          objetivo: "Comprender el mecanismo de atención y sus consecuencias prácticas.",
          conceptos: [
            "Atención: cada token 'mira' a los demás y pesa cuáles importan para su significado.",
            "Embeddings: vectores que colocan palabras parecidas cerca en un espacio numérico.",
            "El entrenamiento masivo crea capacidades que no se programaron una por una (emergencia).",
            "Alucinación: el modelo completa patrones plausibles; no consulta una base de hechos por defecto.",
          ],
          estrategia: "Para reducir invenciones: dale las fuentes en el contexto, pídele que cite qué parte usó y verifica los datos críticos fuera del modelo.",
          reto: "Haz una pregunta factual a un modelo sin darle fuentes y luego con un texto fuente pegado. Anota qué cambió y qué verificarías tú.",
        },
        en: {
          titulo: "Attention and Transformers: why context rules",
          objetivo: "Understand the attention mechanism and its practical consequences.",
          conceptos: [
            "Attention: each token 'looks' at the others and weighs which ones matter for its meaning.",
            "Embeddings: vectors that place similar words near each other in a numeric space.",
            "Massive training creates capabilities nobody programmed one by one (emergence).",
            "Hallucination: the model completes plausible patterns; by default it does not consult a fact base.",
          ],
          estrategia: "To reduce inventions: give it the sources in context, ask it to cite which part it used, and verify critical facts outside the model.",
          reto: "Ask a model a factual question without sources, then with a source text pasted in. Note what changed and what you would verify yourself.",
        },
      },
      {
        id: "nlp3-prompts",
        minutos: 35,
        videos: [V.rubenPlaylist],
        es: {
          titulo: "Prompt engineering con método: rol, tarea, contexto, formato",
          objetivo: "Escribir instrucciones reproducibles que produzcan salidas útiles a la primera o segunda vez.",
          conceptos: [
            "Anatomía de un buen prompt: rol, tarea, contexto, restricciones, formato de salida y ejemplos.",
            "Few-shot: 2–3 ejemplos del resultado deseado valen más que párrafos de explicación.",
            "Descompón: pide primero el plan o los datos, luego la redacción; pasos cortos, menos errores.",
            "Itera con registro: guarda los prompts que funcionan como plantillas versionadas.",
          ],
          estrategia: "Crea tu biblioteca de prompts por tarea (cotizar, responder clientes, resumir reuniones) con variables entre llaves; reutiliza y mejora, no reescribas de cero.",
          reto: "Escribe un prompt plantilla para una tarea semanal tuya con rol, contexto, formato y 1 ejemplo. Pruébalo 3 veces y anota qué ajustarías.",
        },
        en: {
          titulo: "Prompt engineering with method: role, task, context, format",
          objetivo: "Write reproducible instructions that produce useful output on the first or second try.",
          conceptos: [
            "Anatomy of a good prompt: role, task, context, constraints, output format, and examples.",
            "Few-shot: 2–3 examples of the desired result beat paragraphs of explanation.",
            "Decompose: ask for the plan or the data first, then the writing; short steps, fewer errors.",
            "Iterate with a log: keep prompts that work as versioned templates.",
          ],
          estrategia: "Build your prompt library by task (quoting, answering customers, summarizing meetings) with variables in braces; reuse and improve instead of rewriting from zero.",
          reto: "Write a template prompt for one weekly task of yours with role, context, format, and 1 example. Test it 3 times and note what you would adjust.",
        },
      },
      {
        id: "nlp4-generativa",
        minutos: 35,
        videos: [V.msLearnAi],
        es: {
          titulo: "IA generativa multimodal: texto, imagen, audio y video con control",
          objetivo: "Usar generación multimodal con criterios de calidad, derechos y revisión humana.",
          conceptos: [
            "Difusión: las imágenes se generan refinando ruido paso a paso guiado por el texto.",
            "Consistencia: personajes y marcas se fijan con referencias, semillas y edición, no con suerte.",
            "Derechos: verifica licencias de salida y no imites marcas ni personas sin permiso.",
            "Control de calidad: checklist humano antes de publicar (manos, texto en imagen, datos).",
          ],
          estrategia: "Flujo seguro: genera opciones → selecciona → edita → revisa datos y derechos → publica. La IA acelera el borrador; el criterio sigue siendo tuyo.",
          reto: "Genera 3 variantes de una pieza para tu negocio y evalúalas con una checklist de 5 puntos que tú definas. Quédate con una y justifica.",
        },
        en: {
          titulo: "Multimodal generative AI: text, image, audio, and video with control",
          objetivo: "Use multimodal generation with quality, rights, and human-review criteria.",
          conceptos: [
            "Diffusion: images are generated by refining noise step by step, guided by text.",
            "Consistency: characters and brands are fixed with references, seeds, and editing, not luck.",
            "Rights: check output licenses and do not imitate brands or people without permission.",
            "Quality control: a human checklist before publishing (hands, text in image, facts).",
          ],
          estrategia: "Safe flow: generate options → select → edit → check facts and rights → publish. AI speeds up the draft; judgment stays yours.",
          reto: "Generate 3 variants of one piece for your business and score them with a 5-point checklist you define. Keep one and justify it.",
        },
      },
    ],
  },
  {
    id: "agentes-negocios",
    es: {
      titulo: "Módulo 5 · Agentes, automatización e IA para negocios",
      descripcion: "De responder a ejecutar: agentes con herramientas, automatización de procesos y estrategia de adopción con ROI medible.",
    },
    en: {
      titulo: "Module 5 · Agents, Automation, and AI for Business",
      descripcion: "From answering to executing: agents with tools, process automation, and an adoption strategy with measurable ROI.",
    },
    lecciones: [
      {
        id: "ag1-agentes",
        minutos: 35,
        videos: [V.msAiBeginners],
        es: {
          titulo: "Agentes de IA: planificar, usar herramientas y verificar",
          objetivo: "Entender el bucle de un agente y dónde poner los límites humanos.",
          conceptos: [
            "Agente = modelo + herramientas + memoria + bucle de observación y acción.",
            "Herramientas: APIs, buscadores, hojas de cálculo; el agente decide cuál llamar y con qué datos.",
            "Riesgos: bucles infinitos, acciones irreversibles, datos sensibles en prompts.",
            "Guardarraíles: permisos mínimos, confirmación humana en acciones críticas, registro de todo.",
          ],
          estrategia: "Empieza con agentes de solo lectura (investigar, resumir, preparar borradores). Dar permiso de escritura es el último paso, no el primero.",
          reto: "Diseña en papel un agente para una tarea tuya: qué herramientas usaría, qué nunca debe hacer sin tu aprobación y cómo registrarías sus acciones.",
        },
        en: {
          titulo: "AI agents: planning, using tools, and verifying",
          objetivo: "Understand an agent's loop and where to place human limits.",
          conceptos: [
            "Agent = model + tools + memory + an observe-act loop.",
            "Tools: APIs, search, spreadsheets; the agent decides which to call and with what data.",
            "Risks: infinite loops, irreversible actions, sensitive data in prompts.",
            "Guardrails: least privilege, human confirmation on critical actions, logging everything.",
          ],
          estrategia: "Start with read-only agents (research, summarize, prepare drafts). Granting write permission is the last step, not the first.",
          reto: "Design on paper an agent for one of your tasks: which tools it would use, what it must never do without your approval, and how you would log its actions.",
        },
      },
      {
        id: "ag2-rag",
        minutos: 35,
        videos: [V.msLearnAi],
        es: {
          titulo: "RAG y asistentes con tus documentos: respuestas con fuente",
          objetivo: "Conectar un modelo a tu información para responder con evidencia, no de memoria.",
          conceptos: [
            "RAG: buscar fragmentos relevantes de tus documentos y dárselos al modelo como contexto.",
            "Embeddings + base vectorial: encontrar por significado, no solo por palabras exactas.",
            "Citas: exige que la respuesta indique de qué documento salió cada afirmación.",
            "Actualización: si la fuente cambia y el índice no, el asistente envejece en silencio.",
          ],
          estrategia: "Empieza con tus documentos más consultados (precios, políticas, catálogo) y mide: ¿responde bien 9 de 10 preguntas reales de clientes?",
          reto: "Reúne 10 preguntas reales que te hacen clientes y localiza en qué documento tuyo está cada respuesta. Esa es tu primera base RAG.",
        },
        en: {
          titulo: "RAG and assistants over your documents: answers with sources",
          objetivo: "Connect a model to your information so it answers with evidence, not from memory.",
          conceptos: [
            "RAG: retrieve relevant fragments of your documents and give them to the model as context.",
            "Embeddings + vector store: find by meaning, not only by exact words.",
            "Citations: require the answer to state which document each claim came from.",
            "Freshness: if the source changes and the index does not, the assistant ages silently.",
          ],
          estrategia: "Start with your most-asked documents (prices, policies, catalog) and measure: does it answer 9 of 10 real customer questions correctly?",
          reto: "Gather 10 real questions customers ask you and locate which of your documents holds each answer. That is your first RAG base.",
        },
      },
      {
        id: "ag3-automatizacion",
        minutos: 30,
        videos: [V.rubenPlaylist],
        es: {
          titulo: "Automatización inteligente: procesos que se pagan solos",
          objetivo: "Elegir procesos automatizables por volumen, repetitividad y costo del error.",
          conceptos: [
            "Candidatos ideales: alto volumen, reglas claras, entrada digital, error barato y detectable.",
            "Patrones: clasificar y enrutar, extraer datos de documentos, generar borradores, alertas.",
            "Humano en el bucle: la máquina prepara, la persona aprueba donde el error cuesta.",
            "Medición: horas ahorradas y errores evitados, antes y después, con números.",
          ],
          estrategia: "Automatiza primero lo aburrido y frecuente (copiar datos, responder lo mismo, reportes). Lo raro y delicado se queda humano hasta demostrar lo contrario.",
          reto: "Cronometra una tarea repetitiva de tu semana durante 3 días. Calcula su costo mensual y decide si merece automatización.",
        },
        en: {
          titulo: "Smart automation: processes that pay for themselves",
          objetivo: "Choose automatable processes by volume, repetitiveness, and error cost.",
          conceptos: [
            "Ideal candidates: high volume, clear rules, digital input, cheap and detectable errors.",
            "Patterns: classify and route, extract data from documents, draft, alert.",
            "Human in the loop: the machine prepares, the person approves where errors cost.",
            "Measurement: hours saved and errors avoided, before and after, with numbers.",
          ],
          estrategia: "Automate the boring and frequent first (copying data, answering the same thing, reports). The rare and delicate stays human until proven otherwise.",
          reto: "Time one repetitive task of your week for 3 days. Compute its monthly cost and decide whether it deserves automation.",
        },
      },
      {
        id: "ag4-estrategia",
        minutos: 35,
        videos: [V.msLearnAi],
        es: {
          titulo: "Estrategia de adopción: casos de uso, ROI y hoja de ruta",
          objetivo: "Convertir entusiasmo en un plan con prioridades, costos y resultados medibles.",
          conceptos: [
            "Caso de uso válido: problema medible, dueño responsable, datos disponibles, éxito definido.",
            "ROI honesto: incluye licencias, integración, revisión humana y mantenimiento.",
            "Hoja de ruta: piloto pequeño → medición → escala o descarte; nada de 'IA en todo' de golpe.",
            "Capacitación: la herramienta sin hábito nuevo es gasto, no inversión.",
          ],
          estrategia: "Prioriza por impacto × facilidad. Un piloto de 30 días con una métrica clara vale más que un plan anual sin medir nada.",
          reto: "Escribe tu piloto de 30 días: proceso, métrica actual, meta, costo estimado y fecha de revisión. Una página, sin adornos.",
        },
        en: {
          titulo: "Adoption strategy: use cases, ROI, and roadmap",
          objetivo: "Turn enthusiasm into a plan with priorities, costs, and measurable results.",
          conceptos: [
            "Valid use case: measurable problem, accountable owner, available data, defined success.",
            "Honest ROI: includes licenses, integration, human review, and maintenance.",
            "Roadmap: small pilot → measurement → scale or discard; no 'AI everywhere' at once.",
            "Training: a tool without a new habit is an expense, not an investment.",
          ],
          estrategia: "Prioritize by impact × ease. A 30-day pilot with one clear metric beats a yearly plan that measures nothing.",
          reto: "Write your 30-day pilot: process, current metric, target, estimated cost, and review date. One page, no decoration.",
        },
      },
    ],
  },
  {
    id: "etica-proyecto",
    es: {
      titulo: "Módulo 6 · Ética, seguridad y proyecto final",
      descripcion: "Usar la IA con responsabilidad: sesgos, privacidad, regulación y un proyecto integrador que demuestre lo aprendido.",
    },
    en: {
      titulo: "Module 6 · Ethics, Safety, and Final Project",
      descripcion: "Use AI responsibly: bias, privacy, regulation, and an integrative project that proves what you learned.",
    },
    lecciones: [
      {
        id: "et1-sesgos",
        minutos: 30,
        videos: [V.elementsOfAi],
        es: {
          titulo: "Sesgos y equidad: cuando el modelo aprende lo que no debe",
          objetivo: "Detectar sesgos en datos y resultados y mitigarlos con proceso, no con deseos.",
          conceptos: [
            "Sesgo histórico: el pasado injusto se convierte en predicción 'objetiva'.",
            "Sesgo de medición: medir mal a un grupo produce decisiones torcidas sobre ese grupo.",
            "Equidad no es una métrica única: igualar tasas y igualar errores a veces chocan.",
            "Auditoría: probar el sistema por subgrupos antes y después de desplegar.",
          ],
          estrategia: "Si tu sistema decide sobre personas (crédito, empleo, precios), exige pruebas por subgrupo y una vía de apelación humana documentada.",
          reto: "Toma un caso público de sesgo algorítmico que recuerdes y anota: qué dato lo causó, quién salió dañado y qué control lo habría evitado.",
        },
        en: {
          titulo: "Bias and fairness: when the model learns what it should not",
          objetivo: "Detect bias in data and outcomes and mitigate it with process, not wishes.",
          conceptos: [
            "Historical bias: an unfair past becomes an 'objective' prediction.",
            "Measurement bias: measuring a group badly produces skewed decisions about that group.",
            "Fairness is not a single metric: equal rates and equal errors sometimes conflict.",
            "Auditing: test the system by subgroup before and after deployment.",
          ],
          estrategia: "If your system decides about people (credit, hiring, pricing), require subgroup testing and a documented human appeal path.",
          reto: "Take a public case of algorithmic bias you remember and note: what data caused it, who was harmed, and what control would have prevented it.",
        },
      },
      {
        id: "et2-privacidad",
        minutos: 30,
        videos: [V.msLearnAi],
        es: {
          titulo: "Privacidad y seguridad: datos personales en la era de los LLM",
          objetivo: "Proteger datos propios y de clientes al usar servicios de IA.",
          conceptos: [
            "Minimización: envía solo el dato necesario; anonimiza nombres y números antes de pegar.",
            "Retención: revisa si el proveedor entrena con tus entradas y cuánto tiempo las guarda.",
            "Inyección de prompts: texto malicioso dentro de documentos puede secuestrar a un agente.",
            "Secretos: llaves y contraseñas nunca van en prompts, chats ni repositorios públicos.",
          ],
          estrategia: "Clasifica tus datos en tres niveles (público, interno, sensible) y define qué nivel puede tocar cada herramienta. Lo sensible no sale de tu control.",
          reto: "Revisa tus últimos 5 usos de IA y marca qué datos personales incluiste. Reescribe uno con datos anonimizados.",
        },
        en: {
          titulo: "Privacy and security: personal data in the LLM era",
          objetivo: "Protect your data and your customers' data when using AI services.",
          conceptos: [
            "Minimization: send only the necessary data; anonymize names and numbers before pasting.",
            "Retention: check whether the provider trains on your inputs and how long it keeps them.",
            "Prompt injection: malicious text inside documents can hijack an agent.",
            "Secrets: keys and passwords never go in prompts, chats, or public repositories.",
          ],
          estrategia: "Classify your data in three levels (public, internal, sensitive) and define which level each tool may touch. Sensitive data never leaves your control.",
          reto: "Review your last 5 AI uses and mark what personal data you included. Rewrite one with anonymized data.",
        },
      },
      {
        id: "et3-regulacion",
        minutos: 30,
        videos: [V.elementsOfAi],
        es: {
          titulo: "Regulación y responsabilidad: quién responde cuando la IA falla",
          objetivo: "Ubicar las obligaciones básicas de transparencia y responsabilidad al desplegar IA.",
          conceptos: [
            "Transparencia: avisar cuando un contenido o decisión lo generó una IA, según el contexto.",
            "Responsabilidad: la empresa que despliega responde; 'lo dijo el modelo' no es defensa.",
            "Marcos por riesgo: los usos de alto impacto (salud, crédito, empleo) cargan más obligaciones.",
            "Documentación: registra datos, decisiones y revisiones; lo no documentado no se puede defender.",
          ],
          estrategia: "Mantén una ficha por sistema de IA: propósito, datos, dueño, riesgos, controles y fecha de revisión. Una página por sistema evita meses de problemas.",
          reto: "Redacta la ficha de un sistema de IA que uses o planees usar, con sus riesgos y controles en lenguaje simple.",
        },
        en: {
          titulo: "Regulation and accountability: who answers when AI fails",
          objetivo: "Locate the basic transparency and accountability duties when deploying AI.",
          conceptos: [
            "Transparency: disclose when content or a decision was AI-generated, as the context requires.",
            "Accountability: the deploying company answers; 'the model said so' is not a defense.",
            "Risk-based frameworks: high-impact uses (health, credit, hiring) carry more duties.",
            "Documentation: record data, decisions, and reviews; what is not documented cannot be defended.",
          ],
          estrategia: "Keep one sheet per AI system: purpose, data, owner, risks, controls, and review date. One page per system prevents months of trouble.",
          reto: "Draft the sheet for one AI system you use or plan to use, with its risks and controls in plain language.",
        },
      },
      {
        id: "et4-proyecto",
        minutos: 60,
        videos: [V.rubenPlaylist],
        es: {
          titulo: "Proyecto final integrador: tu caso de IA de principio a fin",
          objetivo: "Aplicar todo el diplomado en un proyecto real, medible y presentable.",
          conceptos: [
            "Alcance: un problema, una métrica, un dueño, una fecha. Sin eso no hay proyecto, hay idea.",
            "Construcción: datos → línea base → solución (reglas, ML, LLM o agente) → evaluación honesta.",
            "Presentación: problema, método, resultados con números, límites y siguiente paso.",
            "Portafolio: el proyecto documentado vale más que cualquier lista de cursos.",
          ],
          estrategia: "Elige el proyecto de tu piloto del Módulo 5 y llévalo a resultado medido. Documenta también lo que no funcionó: eso demuestra criterio.",
          reto: "Entrega tu proyecto: una página con problema, datos, método, métrica antes/después, costos y qué harías distinto. Al completarlo y marcar todas las lecciones, genera tu certificado de finalización.",
        },
        en: {
          titulo: "Integrative final project: your AI case from start to finish",
          objetivo: "Apply the whole diplomado in a real, measurable, presentable project.",
          conceptos: [
            "Scope: one problem, one metric, one owner, one date. Without that there is no project, only an idea.",
            "Build: data → baseline → solution (rules, ML, LLM, or agent) → honest evaluation.",
            "Presentation: problem, method, results with numbers, limits, and next step.",
            "Portfolio: a documented project is worth more than any list of courses.",
          ],
          estrategia: "Take your Module 5 pilot and carry it to a measured result. Document what did not work too: that demonstrates judgment.",
          reto: "Deliver your project: one page with problem, data, method, before/after metric, costs, and what you would do differently. When it is done and every lesson is marked, generate your completion certificate.",
        },
      },
    ],
  },
];

// ------------------------------------------------------------ helpers --

/** Checkout oficial del Diplomado en Square (link de Rubén,
 * 2026-12-16). El precio vive en el backend (DIPLOMADO_PRICE_USD);
 * este link cobra ese precio en el checkout seguro de Square
 * (tarjeta, Google Pay, Cash App Pay). Tras el pago, el equipo
 * activa el acceso con el recibo del comprador: no hay entrega
 * automática inventada. */
export const DIPLOMADO_SQUARE_URL = "https://square.link/u/ij3U3liY";

/** Videos únicos enlazados en las lecciones (fuentes verificadas). */
export const DIPLOMADO_TOTAL_VIDEOS = new Set(
  DIPLOMADO_MODULOS.flatMap((m) => m.lecciones.flatMap((l) => l.videos.map((v) => v.url))),
).size;

/** Qué vas a lograr, un resultado por módulo, derivado del temario
 * real de cada módulo. Sin promesas de empleo ni de ingresos. */
export const DIPLOMADO_LOGROS: { moduloId: string; es: string; en: string }[] = [
  {
    moduloId: "fundamentos",
    es: "Distinguir qué es IA y qué no, ubicar cada subcampo y juzgar con criterio cuándo conviene usarla.",
    en: "Tell what AI is and is not, place each subfield, and judge with criteria when it is worth using.",
  },
  {
    moduloId: "machine-learning",
    es: "Entender los tipos de aprendizaje y los algoritmos esenciales, evaluar un modelo sin autoengañarte y construir tu primer modelo paso a paso.",
    en: "Understand the learning types and essential algorithms, evaluate a model without fooling yourself, and build your first model step by step.",
  },
  {
    moduloId: "deep-learning",
    es: "Explicar cómo aprende una red neuronal (gradiente, backpropagation) y por qué el deep learning funciona en visión y lenguaje.",
    en: "Explain how a neural network learns (gradient, backpropagation) and why deep learning works for vision and language.",
  },
  {
    moduloId: "nlp-llm-generativa",
    es: "Usar LLMs e IA generativa con prompts sólidos y saber qué pueden y qué no pueden hacer los Transformers.",
    en: "Use LLMs and generative AI with solid prompts and know what Transformers can and cannot do.",
  },
  {
    moduloId: "agentes-negocios",
    es: "Diseñar agentes y automatizaciones para tu negocio con guardarraíles: control humano, RAG con tus documentos y retorno medible.",
    en: "Design agents and automations for your business with guardrails: human control, RAG over your documents, and measurable return.",
  },
  {
    moduloId: "etica-proyecto",
    es: "Aplicar la IA con ética y cerrar con un proyecto final integrador que junte todo lo aprendido.",
    en: "Apply AI ethically and finish with an integrative final project that brings everything together.",
  },
];

export const DIPLOMADO_TOTAL_LECCIONES = DIPLOMADO_MODULOS.reduce(
  (n, m) => n + m.lecciones.length,
  0,
);

export const DIPLOMADO_TOTAL_MINUTOS = DIPLOMADO_MODULOS.reduce(
  (n, m) => n + m.lecciones.reduce((s, l) => s + l.minutos, 0),
  0,
);

/** Horas estimadas de estudio, calculadas de los minutos reales por
 * lección (lectura + video + reto), redondeadas a media hora. */
export function diplomadoHorasEstimadas(): number {
  return Math.round((DIPLOMADO_TOTAL_MINUTOS / 60) * 2) / 2;
}

export function diplomadoProgreso(completadas: ReadonlySet<string>): {
  hechas: number;
  total: number;
  porcentaje: number;
  completo: boolean;
} {
  const total = DIPLOMADO_TOTAL_LECCIONES;
  const hechas = DIPLOMADO_MODULOS.reduce(
    (n, m) => n + m.lecciones.filter((l) => completadas.has(l.id)).length,
    0,
  );
  return {
    hechas,
    total,
    porcentaje: total === 0 ? 0 : Math.round((hechas / total) * 100),
    completo: total > 0 && hechas === total,
  };
}

export function diplomadoProgresoModulo(
  modulo: DiplomadoModulo,
  completadas: ReadonlySet<string>,
): { hechas: number; total: number; porcentaje: number } {
  const total = modulo.lecciones.length;
  const hechas = modulo.lecciones.filter((l) => completadas.has(l.id)).length;
  return {
    hechas,
    total,
    porcentaje: total === 0 ? 0 : Math.round((hechas / total) * 100),
  };
}
