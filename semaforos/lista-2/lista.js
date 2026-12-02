/* Lista 2: variáveis de condição e semáforos (caps. 30 e 31), no formato da lista de exercícios
   (skill lista-exercicios). */
window.LISTA = {
  "titulo": "M16 - Lista 2",
  "subtitulo": "Variáveis de condição e semáforos (caps. 30 e 31)",
  "mostrarGrau": false,
  "questoes": [
    {
      "dif": "média",
      "cap": 30,
      "enunciado": "Para a thread principal esperar uma thread filha terminar, uma equipe escreveu estas funções. A filha chama `thr_exit()` no fim, e a principal chama `thr_join()` logo depois de criar a filha:",
      "codigo": [
        {
          "titulo": "join.c",
          "fonte": 20,
          "texto": "void thr_exit() {\n    pthread_mutex_lock(&m);\n    pthread_cond_signal(&c);\n    pthread_mutex_unlock(&m);\n}\n\nvoid thr_join() {\n    pthread_mutex_lock(&m);\n    pthread_cond_wait(&c, &m);\n    pthread_mutex_unlock(&m);\n}"
        }
      ],
      "depois": "Na maioria das execuções funciona, mas às vezes a thread principal **fica bloqueada para sempre** em `thr_join()`.",
      "comando": "**Por que isso acontece, e o que falta no código?**",
      "alt": [
        "Se a filha **sinaliza antes** de a principal chamar o wait, o sinal se perde; falta uma **variável de estado** testada antes de dormir.",
        "A principal dorme no wait **segurando o lock** `m`, e a filha fica parada no lock sem conseguir sinalizar; falta soltar o lock antes do wait.",
        "O `pthread_cond_signal` acorda **uma thread qualquer** do processo, não necessariamente a principal; falta indicar ao signal qual thread acordar.",
        "Com **várias CPUs**, as duas threads podem adquirir o lock `m` ao mesmo tempo e se atrapalhar; falta trocar o mutex por um **spin lock**."
      ],
      "gab": 0,
      "fb": [
        "Isso mesmo. Se a filha chama `thr_exit()` antes de a principal chegar ao wait, ninguém dorme em `c` e o sinal não tem efeito: uma variável de condição não guarda sinais. A correção é a variável `done`: a filha põe `done = 1` antes de sinalizar, e a principal só dorme `while (done == 0)`.",
        "Essa alternativa representa um erro comum: achar que o wait dorme segurando o lock. O `pthread_cond_wait` solta `m` ao dormir, de forma atômica, e a filha consegue pegá-lo.",
        "Essa alternativa representa um erro comum: achar que o sinal é global. O `signal` acorda uma thread da fila daquela variável de condição, e só a principal dorme em `c`.",
        "Essa alternativa representa um erro comum: desconfiar que o lock falha com várias CPUs. O mutex garante exclusão mútua com qualquer número de CPUs, e um spin lock não mudaria a perda do sinal."
      ],
      "revisar": "OSTEP, cap. 30, seção 30.1 (Definition and Routines), figs. 30.3 e 30.4"
    },
    {
      "dif": "média",
      "cap": 31,
      "enunciado": "Ao iniciar, um serviço cria uma thread que **carrega a configuração** do disco. A thread principal só pode começar a atender pedidos **depois** que a configuração estiver carregada. A equipe usou o semáforo `pronto`:",
      "codigo": [
        {
          "titulo": "config.c",
          "fonte": 17,
          "texto": "sem_t pronto;\n\nvoid *carrega(void *arg) {\n    le_configuracao();\n    sem_post(&pronto);            // avisa que terminou\n    return NULL;\n}\n\nint main() {\n    pthread_t t;\n    sem_init(&pronto, 0, VALOR);  // VALOR = ?\n    pthread_create(&t, NULL, carrega, NULL);\n    sem_wait(&pronto);            // espera a configuração\n    atende_pedidos();\n}"
        }
      ],
      "comando": "**Qual deve ser o `VALOR` inicial de `pronto`, e por quê?**",
      "alt": [
        "**1**, o valor usual de um semáforo: a principal passa no primeiro wait, e o post da carga só repõe o valor.",
        "**2**, uma unidade para cada thread envolvida: assim nenhuma das duas dorme na sua operação no semáforo.",
        "**0**, mas só se a principal chegar primeiro ao wait: se o post vier antes, ele **se perde**, como um sinal de CV.",
        "**0**: a principal só passa após um post; se ele vier antes, **fica guardado** no valor e o wait retorna na hora."
      ],
      "gab": 3,
      "fb": [
        "Essa alternativa representa um erro comum: tratar todo semáforo como lock. Com valor 1, o primeiro wait retorna na hora, e a principal atenderia pedidos com a configuração ainda por carregar.",
        "Essa alternativa representa um erro comum: achar que o valor inicial é o número de threads. Com 2, a principal também passa sem esperar a carga.",
        "Essa alternativa representa um erro comum: transferir ao semáforo o comportamento da variável de condição. O semáforo guarda o post no seu valor, e por isso a ordem de chegada não importa.",
        "Isso mesmo. Para ordenar eventos, o semáforo começa em 0. Se a principal chega primeiro, o wait leva o valor a −1 e ela dorme até o post. Se a carga termina primeiro, o post leva o valor a 1, e o wait o leva a 0 e retorna sem dormir."
      ],
      "revisar": "OSTEP, cap. 31, seção 31.3 (Semaphores For Ordering), figs. 31.6 a 31.8"
    },
    {
      "dif": "média",
      "cap": 31,
      "enunciado": "Um serviço de relatórios usa **200 threads**, todas executando a função abaixo. Só `processa_pesado()` usa muita memória: **2 GB** por thread, durante alguns segundos.",
      "codigo": [
        {
          "titulo": "relatorio.c",
          "fonte": 17,
          "texto": "sem_t vagas;            // sem_init(&vagas, 0, VALOR)\n\nvoid *relatorio(void *arg) {\n    prepara();          // pouca memória\n    /* ponto 1 */\n    processa_pesado();  // aloca 2 GB por alguns segundos\n    /* ponto 2 */\n    finaliza();         // pouca memória\n    return NULL;\n}"
        }
      ],
      "depois": "A máquina tem **32 GB** disponíveis para esse trecho; quando o total passa disso, ela entra em swap e tudo fica lento. A equipe quer **o maior número de threads em `processa_pesado()` ao mesmo tempo** sem passar do limite de memória.",
      "comando": "**Qual solução atende ao objetivo?**",
      "alt": [
        "`VALOR` = **1**, com `sem_wait` no ponto 1 e `sem_post` no ponto 2, para que a memória nunca seja disputada.",
        "`VALOR` = **16**, com `sem_wait` no ponto 1 e `sem_post` no ponto 2, para que no máximo 16 fiquem no trecho.",
        "`VALOR` = **200**, com `sem_wait` no ponto 1 e `sem_post` no ponto 2, para que cada thread tenha a própria vaga.",
        "`VALOR` = **16**, com `sem_post` no ponto 1 e `sem_wait` no ponto 2, para que cada thread reserve a vaga ao entrar."
      ],
      "gab": 1,
      "fb": [
        "Essa alternativa representa um erro comum: usar o semáforo como lock por segurança. A memória nunca passa do limite, mas só uma thread por vez entra no trecho, o que desperdiça 15 das 16 vagas.",
        "Isso mesmo. Com 32 GB e 2 GB por thread, cabem 16 threads no trecho. O semáforo com valor inicial 16 conta essas vagas: cada wait pega uma, e a 17ª thread dorme até alguma sair e fazer o post. É o thread throttling.",
        "Essa alternativa representa um erro comum: achar que o valor inicial é o número de threads. Com 200 vagas, ninguém espera, as 200 podem entrar juntas e a máquina entra em swap.",
        "Essa alternativa representa um erro comum: inverter o papel das operações. O post antes do trecho aumenta o valor em vez de pegar uma vaga, e o semáforo não limita nada."
      ],
      "revisar": "OSTEP, cap. 31, seção 31.7 (Thread Throttling)"
    },
    {
      "dif": "média",
      "cap": 31,
      "enunciado": "Uma tabela de preços é consultada por **centenas de threads** e atualizada por **uma thread** a cada minuto. Ela é protegida por este lock de leitores e escritores, em que `lock` e `writelock` são semáforos que começam em 1 e `readers` começa em 0:",
      "codigo": [
        {
          "titulo": "rwlock.c",
          "fonte": 18,
          "texto": "void acquire_readlock(rwlock_t *rw) {\n    sem_wait(&rw->lock);\n    rw->readers++;\n    if (rw->readers == 1)  // primeiro leitor\n        sem_wait(&rw->writelock);\n    sem_post(&rw->lock);\n}\n\nvoid release_readlock(rwlock_t *rw) {\n    sem_wait(&rw->lock);\n    rw->readers--;\n    if (rw->readers == 0)  // último leitor\n        sem_post(&rw->writelock);\n    sem_post(&rw->lock);\n}\n\nvoid acquire_writelock(rwlock_t *rw) {\n    sem_wait(&rw->writelock);\n}\nvoid release_writelock(rwlock_t *rw) {\n    sem_post(&rw->writelock);\n}"
        }
      ],
      "depois": "No horário de pico, as consultas funcionam normalmente, mas a thread de atualização fica parada em `acquire_writelock()`: a atualização **demora muitos minutos** e às vezes **não acontece**.",
      "comando": "**Qual é a causa?**",
      "alt": [
        "O escritor espera os leitores **sem necessidade**, já que leituras não alteram os dados; o erro é pegar o `writelock` enquanto há leitores.",
        "Os leitores **giram** no `sem_wait(&rw->writelock)` e ocupam a CPU, e a thread do escritor raramente é escolhida para rodar.",
        "Enquanto houver algum leitor dentro, os novos entram sem esperar o `writelock`; com consultas sem parar, o escritor **passa fome**.",
        "Cada leitor que entra faz wait no `writelock`, e o valor fica **muito negativo**; o escritor espera até ele voltar a 1."
      ],
      "gab": 2,
      "fb": [
        "Essa alternativa representa um erro comum: achar que leituras não precisam ser excluídas da escrita. Uma consulta durante a atualização poderia ler preços pela metade; esperar os leitores saírem é o que garante a correção.",
        "Essa alternativa representa um erro comum: achar que `sem_wait` gira. A thread que espera num semáforo dorme; além disso, só o primeiro leitor faz wait no `writelock`.",
        "Isso mesmo. Só o primeiro leitor pega o `writelock`, e só o último o devolve. Enquanto houver ao menos um leitor dentro, os que chegam apenas incrementam `readers` e entram, mesmo com o escritor esperando. No pico, `readers` nunca volta a 0, e o escritor passa fome.",
        "Essa alternativa representa um erro comum: ler o código como se todo leitor decrementasse o `writelock`. Só o primeiro faz wait nele (e só o último faz post); os outros apenas incrementam `readers`."
      ],
      "revisar": "OSTEP, cap. 31, seção 31.5 (Reader-Writer Locks), fig. 31.13"
    }
  ],
  "dissertativas": []
};
