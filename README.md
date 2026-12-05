# ✅ Elder To-Do — Painel Pessoal de Produtividade

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Bootstrap 5](https://img.shields.io/badge/Bootstrap_5-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript_Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=171717)

Uma aplicação web minimalista, moderna e responsiva para gerenciamento diário de tarefas (**To-Do List**), projetada com foco em clareza visual, zero fricção e persistência local no navegador.

---

## 📋 Sobre o Projeto

O **Elder To-Do** funciona como um painel pessoal de produtividade sem necessidade de login, autenticação ou banco de dados externo. Todas as tarefas e a preferência de tema (Claro ou Escuro) são salvas automaticamente no próprio navegador do usuário através da API `localStorage`.

### ✨ Principais Funcionalidades

- **Gerenciamento Completo (CRUD):** Adicione, edite inline, marque como concluída e exclua tarefas de forma instantânea.
- **Tema Claro e Escuro:** Alternância rápida no cabeçalho superior com preservação da escolha do usuário.
- **Filtros Inteligentes:** Visualize **Todas**, apenas as **Pendentes** ou as **Concluídas** através de controle segmentado.
- **Indicadores Dinâmicos:** Contadores automáticos de tarefas pendentes, tarefas concluídas e data atualizada no cabeçalho.
- **Limpeza Rápida:** Botão dedicado para remover todas as tarefas concluídas com um único clique.
- **Persistência Local:** Dados armazenados via `localStorage`, mantendo a lista intacta mesmo após fechar ou atualizar a página.
- **Design Responsivo:** Interface adaptável para desktops, notebooks, tablets e smartphones.

---

## 🎨 Identidade Visual & Design System

A interface segue uma hierarquia visual limpa com cantos levemente arredondados (`12px`), elevação sutil e alto contraste:

### Paleta de Cores

| Elemento | Tema Claro (Padrão) | Tema Escuro |
| :--- | :--- | :--- |
| **Fundo (Canvas)** | `#EFEFEF` (Bright Gray) | `#141414` |
| **Superfície / Cartões** | `#FFFFFF` | `#1C1B1B` |
| **Tipografia Principal** | `#171717` (Chinese Black) | `#F3F0EF` |
| **Botão Principal (CTA)** | `#F9D601` (Golden) | `#FF6B1A` (Orange) |
| **Cor da Marca / Acentos** | `#3670FF` (Ultramarine Blue) | `#FF8C58` |

### Tipografia
- **Títulos e Cabeçalhos:** `Wix Madefor Display`
- **Textos, Inputs e Botões:** `Instrument Sans`
- **Contadores e Horários:** `Spline Sans Mono`

---

## 🗂️ Estrutura de Arquivos

O projeto foi construído utilizando apenas tecnologias nativas da web e Bootstrap 5 via CDN, sem dependências de frameworks JavaScript ou bundlers:

```text
elder-todo/
├── index.html      # Estrutura semântica da aplicação e integração com Bootstrap 5
├── style.css       # Design tokens, variáveis CSS (Light/Dark Mode) e estilos customizados
├── app.js          # Lógica em JavaScript Vanilla (ES6+) e gerenciamento do localStorage
└── README.md       # Documentação do projeto