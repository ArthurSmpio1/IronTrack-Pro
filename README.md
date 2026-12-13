# Gym Tracker

Aplicação web moderna e responsiva para organização de treinos de academia.

## Funcionalidades

- **Perfil**: cadastro e edição de dados pessoais (nome, idade, altura, peso, meta, objetivo e anotações)
- **Histórico de Treinos**: visualização cronológica com filtros por data, exercício e grupo muscular; edição e exclusão
- **Exercícios**: cadastro, edição e exclusão de exercícios com grupo muscular
- **Novo Treino**: criação de treinos com séries, repetições/tempo e carga; criação rápida de exercícios
- **Estatísticas**: gráficos de evolução de peso, progressão de carga, volume total e frequência por grupo muscular
- Tema escuro por padrão com alternância claro/escuro
- Totalmente responsivo (desktop e mobile)

## Estrutura de arquivos

```
gym-tracker/
├── index.html
├── server.js          # Backend HTTP nativo (Node.js puro)
├── package.json
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── data/
│   ├── profile.json
│   ├── exercises.json
│   └── workouts.json
└── README.md
```

## Como rodar

### Requisitos
- Node.js 18 ou superior (sem dependências externas)

### Instalação e execução

```bash
cd gym-tracker
npm start
# ou simplesmente:
node server.js
```

Abra no navegador: [http://localhost:3000](http://localhost:3000)

Os dados são salvos automaticamente nos arquivos JSON da pasta `data/`.

## API

| Método | Rota                    | Descrição              |
|--------|-------------------------|------------------------|
| GET    | /api/profile            | Obter perfil           |
| PUT    | /api/profile            | Atualizar perfil       |
| GET    | /api/exercises          | Listar exercícios      |
| POST   | /api/exercises          | Criar exercício        |
| PUT    | /api/exercises/:id      | Editar exercício       |
| DELETE | /api/exercises/:id      | Excluir exercício      |
| GET    | /api/workouts           | Listar treinos         |
| POST   | /api/workouts           | Criar treino           |
| PUT    | /api/workouts/:id       | Editar treino          |
| DELETE | /api/workouts/:id       | Excluir treino         |

## Tecnologias

- HTML5, CSS3 (variáveis CSS, tema claro/escuro)
- JavaScript vanilla (ES6+)
- Chart.js para gráficos (CDN)
- Node.js HTTP nativo para persistência em JSON (zero dependências)
- Fonte Inter (Google Fonts)
