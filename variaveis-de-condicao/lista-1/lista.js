/* Lista 1: threads, locks e estruturas de dados com locks (caps. 26 a 29), no formato da lista de exercícios
   (skill lista-exercicios). A dissertativa fica no fim, sem resposta. */
window.LISTA = {
  "titulo": "M16 - Lista 1",
  "subtitulo": "Threads, locks e estruturas de dados com locks",
  "mostrarGrau": false,
  "questoes": [
    {
      "dif": "fácil",
      "cap": 26,
      "enunciado": "Um servidor web cria uma thread para cada conexão aberta. Todas as threads executam a mesma função `atende()`.",
      "comando": "**Qual destes elementos é exclusivo de cada thread**, isto é, não é compartilhado com as outras threads do servidor?",
      "alt": [
        "O conjunto de **variáveis globais** declaradas no programa.",
        "A área de **heap**, onde ficam os dados alocados com `malloc`.",
        "O **espaço de endereçamento** virtual do servidor.",
        "A **pilha**, com as variáveis locais de `atende()`."
      ],
      "gab": 3,
      "fb": [
        "Essa alternativa representa um erro comum: achar que cada thread tem a própria cópia das variáveis globais. Elas são compartilhadas, e é por isso que o acesso a elas pode gerar condições de corrida.",
        "Essa alternativa representa um erro comum: achar que cada thread tem o próprio heap. O heap faz parte do espaço de endereçamento comum, e a memória alocada por uma thread pode ser usada por qualquer outra.",
        "Essa alternativa representa um erro comum: tratar a thread como se fosse um processo. Processos têm espaços de endereçamento separados, mas as threads de um mesmo processo compartilham o mesmo.",
        "Isso mesmo. As threads compartilham o espaço de endereçamento, mas cada uma tem o próprio estado de execução: contador de programa, registradores e uma pilha só dela. Cada thread que executa `atende()` tem as próprias variáveis locais dessa função."
      ],
      "revisar": "OSTEP, cap. 26, introdução do capítulo e fig. 26.1 (Single-Threaded And Multi-Threaded Address Spaces)"
    },
    {
      "dif": "fácil",
      "cap": 26,
      "enunciado": "Um site conta as visitas com o programa abaixo, compilado **sem otimizações**:",
      "codigo": [
        {
          "titulo": "visitas.c",
          "fonte": 17,
          "texto": "int visitas = 0;              // global\n\nvoid *conta(void *arg) {\n    for (int i = 0; i < 500000; i++)  // 500 mil vezes\n        visitas = visitas + 1;\n    return NULL;\n}\n\nint main() {\n    pthread_t t1, t2;\n    pthread_create(&t1, NULL, conta, NULL);\n    pthread_create(&t2, NULL, conta, NULL);\n    pthread_join(t1, NULL);   // espera as duas terminarem\n    pthread_join(t2, NULL);\n    printf(\"%d\\n\", visitas);  // esperado: 1000000\n}"
        }
      ],
      "depois": "O valor impresso **muda a cada execução** e quase sempre fica **abaixo** de 1 milhão.",
      "comando": "**Qual é a causa** desse comportamento?",
      "alt": [
        "O incremento vira **três instruções** (ler, somar, gravar), e outra thread pode alterar `visitas` entre elas.",
        "Cada CPU guarda `visitas` na própria **cache**, e as escritas de uma thread não chegam à cache da outra.",
        "O escalonador interrompe as threads **antes do fim do laço**, e às vezes parte dos incrementos não chega a executar.",
        "Cada thread trabalha sobre uma **cópia própria** de `visitas`, e prevalece a cópia da última thread que termina."
      ],
      "gab": 0,
      "fb": [
        "Isso mesmo. O comando vira três instruções: carregar `visitas`, somar 1 e guardar. Se outra thread lê `visitas` entre o carregamento e o armazenamento, por troca de contexto ou em outra CPU, as duas gravam o mesmo resultado e um incremento se perde. É uma condição de corrida.",
        "Essa alternativa representa um erro comum: atribuir a perda à cache. O hardware mantém as caches coerentes; o problema é as duas threads lerem o mesmo valor antes de qualquer uma escrever.",
        "Essa alternativa representa um erro comum: achar que a preempção faz a thread perder trabalho. A interrupção só adia a execução, e o `pthread_join` garante que o programa só termina depois que as duas threads concluem o laço.",
        "Essa alternativa representa um erro comum: achar que cada thread tem a própria cópia das globais. Com cópias separadas, o resultado seria sempre exatamente 500 mil, e não um valor que varia."
      ],
      "revisar": "OSTEP, cap. 26, seção 26.3 (Why It Gets Worse: Shared Data) e seção 26.4 (The Heart Of The Problem: Uncontrolled Scheduling)"
    },
    {
      "dif": "média",
      "cap": 27,
      "enunciado": "Considere o código a seguir. A thread principal cria a thread, espera o seu término com `pthread_join` e usa o valor devolvido.",
      "codigo": [
        {
          "titulo": "mythread.c",
          "fonte": 20,
          "texto": "typedef struct { int x; int y; } myret_t;\n\nvoid *mythread(void *arg) {\n    myret_t r;\n    r.x = 1;\n    r.y = 2;\n    return (void *) &r;\n}\n\n// na thread principal:\npthread_t p;\nmyret_t *m;\npthread_create(&p, NULL, mythread, NULL);\npthread_join(p, (void **) &m);\nprintf(\"%d %d\\n\", m->x, m->y);"
        }
      ],
      "comando": "**Qual é o erro** desse código, que às vezes até imprime `1 2`?",
      "alt": [
        "Falta um **lock** em volta das atribuições a `r`, pois a thread principal pode ler `r` enquanto ela é escrita.",
        "A função **`pthread_join`** não devolve o retorno da thread; o resultado deveria ir para uma variável global.",
        "A thread deveria terminar com **`pthread_exit`**, porque o `return` encerra o processo inteiro.",
        "A **variável local** `r` deixa de existir quando `mythread` retorna, e o ponteiro devolvido fica inválido."
      ],
      "gab": 3,
      "fb": [
        "Essa alternativa representa um erro comum: pôr um lock em todo erro de concorrência. O `pthread_join` só retorna depois que a thread terminou, então não há leitura concorrente com a escrita; um lock não resolveria o problema, que é o tempo de vida de `r`.",
        "Essa alternativa representa um erro comum: desconhecer a API. O segundo argumento de `pthread_join` serve exatamente para receber o valor de retorno da thread.",
        "Essa alternativa representa um erro comum: confundir o retorno da função da thread com o retorno de `main`. O `return` em `mythread` encerra só aquela thread, com o mesmo efeito de `pthread_exit` com o valor devolvido.",
        "Isso mesmo. Variáveis locais ficam na pilha da thread. Quando `mythread` retorna, `r` é desalocada, e o ponteiro devolvido aponta para memória que pode ser reaproveitada a qualquer momento: o comportamento é indefinido, e imprimir `1 2` é só coincidência. O correto é alocar o resultado no heap, com `malloc`, ou recebê-lo por um ponteiro passado como argumento."
      ],
      "revisar": "OSTEP, cap. 27, seção 27.2 (Thread Completion) e fig. 27.3"
    },
    {
      "dif": "média",
      "cap": 28,
      "enunciado": "Para proteger o arquivo de log de uma aplicação, uma equipe implementou um lock usando apenas a variável `ocupado`, que começa em 0:",
      "codigo": [
        {
          "titulo": "lock.c",
          "fonte": 17,
          "texto": "void lock(lock_t *l) {\n    while (l->ocupado == 1)  // espera o lock ficar livre\n        ;\n    l->ocupado = 1;          // marca o lock como seu\n}\n\nvoid unlock(lock_t *l) {\n    l->ocupado = 0;\n}"
        }
      ],
      "depois": "Em testes com duas threads, às vezes **as duas gravam no log ao mesmo tempo**, e as linhas saem misturadas.",
      "comando": "**Por que as duas threads conseguem entrar** juntas na seção crítica?",
      "alt": [
        "`ocupado` não foi declarado **`volatile`**; com `volatile`, o teste e a atribuição seriam uma operação atômica.",
        "A thread que espera gira em vez de ceder a CPU com **`yield`**; com `yield` no laço, só uma passaria pelo teste.",
        "O teste e a atribuição `ocupado = 1` são **passos separados**; duas threads podem ver 0 antes que uma grave 1.",
        "A thread que espera **desperdiça CPU** girando no `while`; esse tempo perdido pode deixar outra thread passar à frente."
      ],
      "gab": 2,
      "fb": [
        "Essa alternativa representa um erro comum: confundir `volatile` com atomicidade. `volatile` só obriga o compilador a ler e gravar a variável na memória a cada acesso; o teste e a atribuição continuam sendo duas operações separadas.",
        "Essa alternativa representa um erro comum: achar que ceder a CPU resolve a corrida. Isso muda só o que a thread faz enquanto espera; a mesma intercalação entre o teste e a atribuição continua possível.",
        "Isso mesmo. Entre ler `ocupado` e gravar 1, uma thread pode ser interrompida; a outra também lê 0, sai do laço e entra, e as duas ficam na seção crítica. Por isso o hardware oferece instruções atômicas, como test-and-set.",
        "Essa alternativa representa um erro comum: confundir desempenho com correção. Girar desperdiça CPU, mas não é isso que deixa duas threads entrarem na seção crítica."
      ],
      "revisar": "OSTEP, cap. 28, seção 28.6 (A Failed Attempt: Just Using Loads/Stores) e seção 28.7 (Building Working Spin Locks with Test-And-Set)"
    },
    {
      "dif": "média",
      "cap": 28,
      "enunciado": "Dois locks garantem exclusão mútua: um feito com a instrução **test-and-set** e um **ticket lock**, feito com a instrução **fetch-and-add**.",
      "comando": "**O que o ticket lock garante a mais?**",
      "alt": [
        "Que a thread que não consegue o lock **dorme** numa fila, sem girar, até que o lock seja liberado.",
        "Que o lock funciona **sem instrução atômica** do hardware, só com leituras e escritas comuns.",
        "Que as threads obtêm o lock na **ordem em que pediram**, e toda thread que espera acaba entrando.",
        "Que cada thread **espera menos** pelo lock, porque, com a fila em ordem, nenhuma gira à toa."
      ],
      "gab": 2,
      "fb": [
        "Essa alternativa representa um erro comum: confundir o ticket lock com os locks que põem a thread para dormir. Ele também gira: quem espera fica num laço testando `turn`.",
        "Essa alternativa representa um erro comum: confundir o ticket lock com soluções só de software, como a de Peterson. Ele depende do fetch-and-add, que é uma instrução atômica do hardware.",
        "Isso mesmo. Cada thread pega um número (fetch-and-add em `ticket`) e espera até que `turn` chegue a ele; a cada unlock, `turn` avança. As threads entram na ordem de chegada e nenhuma espera para sempre: o lock é justo. No spin lock com test-and-set, quem pega o lock depende da intercalação, e uma thread pode girar indefinidamente (seção 28.8).",
        "Essa alternativa representa um erro comum: achar que um lock justo é mais rápido. A ordem de chegada não reduz a espera, e as threads do ticket lock giram tanto quanto as do test-and-set; justiça e desempenho são critérios diferentes (seção 28.4)."
      ],
      "revisar": "OSTEP, cap. 28, seção 28.11 (Fetch-And-Add), seção 28.8 (Evaluating Spin Locks) e seção 28.4 (Evaluating Locks)"
    },
    {
      "dif": "média",
      "cap": 29,
      "enunciado": "Um contador aproximado tem um **contador local por CPU**, cada um com o próprio lock, e um **contador global** com outro lock. A leitura do contador devolve só o valor global. Cada incremento executa:",
      "codigo": [
        {
          "titulo": "contador.c",
          "fonte": 16,
          "texto": "void incrementa(contador_t *c, int cpu) {\n    lock(&c->llock[cpu]);      // lock local da CPU\n    c->local[cpu]++;\n    if (c->local[cpu] >= S) {  // atingiu o limiar S\n        lock(&c->glock);       // lock global\n        c->global += c->local[cpu];\n        unlock(&c->glock);\n        c->local[cpu] = 0;\n    }\n    unlock(&c->llock[cpu]);\n}"
        }
      ],
      "depois": "Uma equipe usa S = 1.024 e decide **diminuir S para 8**.",
      "comando": "**O que acontece com a escalabilidade e com a precisão do valor global?**",
      "alt": [
        "Escala **melhor**, porque o lock global é usado menos vezes, mas o global fica **mais atrasado** em relação ao real.",
        "Escala **pior**, porque o lock global é usado mais vezes, mas o global fica **mais próximo** do real.",
        "Escala **melhor**, porque o **lock local** fica menos disputado, e o global fica mais próximo do real.",
        "Escala igual, mas o global fica **mais preciso**, porque deixa de **descartar** incrementos que sobravam nos locais."
      ],
      "gab": 1,
      "fb": [
        "Essa alternativa representa um erro comum: inverter a relação de compromisso. Esse é o efeito de aumentar S. Com S menor, cada transferência leva menos incrementos, então há mais transferências e o global fica mais próximo do real.",
        "Isso mesmo. Com S menor, as transferências ficam mais frequentes e o lock global, ponto de disputa entre as CPUs, é adquirido mais vezes: o contador escala pior. Em troca, o global fica no máximo N × S atrás da contagem real, um atraso menor.",
        "Essa alternativa representa um erro comum: pôr a disputa no lugar errado. O lock local é adquirido uma vez por incremento, qualquer que seja S; o que muda com S é o uso do lock global.",
        "Essa alternativa representa um erro comum: confundir atraso com perda. Nenhum incremento é descartado, com nenhum valor de S; o que está nos locais ainda não chegou ao global, mas chega na próxima transferência."
      ],
      "revisar": "OSTEP, cap. 29, seção 29.1 (Concurrent Counters), figs. 29.5 e 29.6"
    },
    {
      "dif": "difícil",
      "cap": 28,
      "enunciado": "Um coletor de telemetria grava as leituras de sensores num arquivo compartilhado. O ambiente:\n• roda em **espaço de usuário**, sobre Linux, num dispositivo com **um único núcleo** de CPU;\n• várias threads gravam no arquivo, protegido por um **spin lock** feito com test-and-set;\n• a seção crítica é **longa**: além de gravar a leitura, ela comprime o bloco e calcula um checksum.\n\nCom 3 threads, o coletor funciona bem. Com 30 threads, a **vazão cai drasticamente**, embora a CPU fique perto de 100% de uso, e o perfilador mostra que quase todo o tempo de CPU é gasto **no laço de espera** da função `lock`.",
      "comando": "**Qual explicação e qual mudança** são as mais adequadas?",
      "alt": [
        "A dona do lock é interrompida no meio da seção longa; mudança: **desabilitar as interrupções** durante a seção crítica.",
        "Com muitas threads, o test-and-set **deixa de garantir exclusão mútua**; mudança: um ticket lock, correto com qualquer número de threads.",
        "O spin lock **não é justo**, e algumas threads ficam sem entrar; mudança: um **ticket lock**, que atende por ordem de chegada e acaba com a espera.",
        "Com um núcleo, quem espera gira a fatia inteira enquanto a dona do lock não roda; mudança: um lock que **põe a thread para dormir**."
      ],
      "gab": 3,
      "fb": [
        "Essa alternativa representa um erro comum: recorrer à primeira solução do capítulo fora do lugar. Desabilitar interrupções é uma operação privilegiada, que um programa em espaço de usuário não pode executar; e, mesmo no kernel, mantê-las desabilitadas numa seção longa faz o sistema perder interrupções.",
        "Essa alternativa representa um erro comum: confundir desempenho com correção. O test-and-set garante exclusão mútua com qualquer número de threads; o problema aqui é desempenho.",
        "Essa alternativa representa um erro comum: achar que um lock justo resolve o desperdício. O sintoma não é inanição, e o ticket lock também gira, então o desperdício continua.",
        "Isso mesmo. Num núcleo único, quando a dona do lock é interrompida no meio da seção longa, cada thread que espera gasta a fatia de tempo inteira girando, e a dona pode esperar até N − 1 fatias para voltar. A solução é deixar de girar: quem não consegue o lock dorme numa fila (futex no Linux) até o unlock."
      ],
      "revisar": "OSTEP, cap. 28, seção 28.8 (Evaluating Spin Locks), seção 28.12 (A Simple Approach: Just Yield, Baby) e seção 28.14 (Using Queues: Sleeping Instead Of Spinning)"
    },
    {
      "dif": "difícil",
      "cap": 29,
      "enunciado": "Uma **lista encadeada** protegida por **um único lock** passa a usar **hand-over-hand locking**: cada nó tem o próprio lock, e a thread pega o lock do próximo nó antes de soltar o do atual. Com 8 threads em 8 CPUs, fazendo buscas e inserções numa lista de 10 mil nós, a nova versão fica **mais lenta**.",
      "comando": "**Qual explicação e qual decisão** são as mais adequadas?",
      "alt": [
        "Pegar e soltar um lock **a cada nó** custa mais do que se ganha; a decisão é voltar ao lock único ou a locks maiores.",
        "Cada thread segura **dois locks** ao mesmo tempo; a decisão é soltar o lock do nó atual antes de pegar o do próximo.",
        "As **buscas** da versão original não usavam lock; a decisão é voltar ao lock único, mas retirá-lo das buscas.",
        "O ganho só aparece em **listas maiores**; a decisão é manter a nova versão e repetir o teste com 1 milhão de nós."
      ],
      "gab": 0,
      "fb": [
        "Isso mesmo. O hand-over-hand deixa várias threads percorrerem a lista ao mesmo tempo, mas cobra a aquisição e a liberação de um lock em cada nó visitado, e esse custo costuma superar o ganho. A recomendação é começar com um lock único e só refinar quando houver um problema de desempenho medido; quando refinar, fazer cada lock proteger uma parte maior, como um lock a cada tantos nós ou uma tabela hash com um lock por bucket (seção 29.4).",
        "Essa alternativa representa um erro comum: achar que segurar dois locks é o problema, quando é isso que garante a correção. Segurar o lock do próximo nó antes de soltar o atual impede que outra thread remova ou altere esse nó no meio da travessia; soltar antes abre uma condição de corrida.",
        "Essa alternativa representa um erro comum: achar que leituras não precisam de lock. Sem lock, uma busca pode ler a lista enquanto uma inserção a altera e seguir ponteiros inconsistentes; na versão original, as buscas também adquiriam o lock.",
        "Essa alternativa representa um erro comum: achar que granularidade mais fina sempre acaba escalando. O custo de um lock por nó é pago em todos os nós visitados, qualquer que seja o tamanho da lista; mesmo com listas muito grandes e muitas threads, o hand-over-hand dificilmente supera o lock único."
      ],
      "revisar": "OSTEP, cap. 29, seção 29.2 (Concurrent Linked Lists), seção 29.4 (Concurrent Hash Table) e seção 29.5 (Summary)"
    }
  ],
  "dissertativas": [
    {
      "enunciado": "Um painel mostra quantos pacotes um servidor já processou no dia. O servidor tem **8 CPUs** e **8 threads**, cada uma fixada numa CPU; a cada pacote, a thread executa `total = total + 1;` sobre a global `total`, **sem sincronização**. No pico (cerca de **16 milhões de pacotes por segundo**), o painel mostra **menos pacotes** que a placa de rede.",
      "itens": [
        "a) **Explique** a perda e **mostre uma intercalação** de duas threads, instrução por instrução, em que uma atualização se perde.",
        "b) **Proponha** um lock, **indique** a instrução atômica em que ele se apoia e **justifique** se é melhor girar ou dormir."
      ],
      "fechamento": "Justifique cada decisão."
    }
  ]
};
