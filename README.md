<p align="center">
  <a href="https://saarthi-welfare-intelligence.vercel.app">
    <img src="assets/saarthi-banner.png" alt="Saarthi. Find the government schemes that fit you, and see exactly why." width="100%">
  </a>
</p>

<p align="center">
  <a href="https://saarthi-welfare-intelligence.vercel.app"><img src="https://img.shields.io/badge/Live_demo-open-2E3AA8?style=for-the-badge&labelColor=1C2260" alt="Open the live demo"></a>
  <img src="https://img.shields.io/badge/Schemes-298-F7B52C?style=for-the-badge&labelColor=1C2260" alt="298 schemes">
  <img src="https://img.shields.io/badge/Languages-11-F7B52C?style=for-the-badge&labelColor=1C2260" alt="11 languages">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F7B52C?style=for-the-badge&labelColor=1C2260" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#see-it">See it</a> &nbsp;·&nbsp;
  <a href="#how-a-decision-is-made">How it decides</a> &nbsp;·&nbsp;
  <a href="#run-it-locally">Run it</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#documentation">Docs</a>
</p>

<br>

India runs hundreds of welfare schemes, and the rules for each one sit on a different portal, in a different circular, in language few people can act on. Saarthi puts 298 central and state schemes in one place. You describe yourself in a sentence, and it shows which schemes fit, which rule decided each one, and which documents to gather before you apply.

> **Written rules decide. AI only explains.**
> No language model ever determines whether someone is eligible.

## See it

<img src="assets/screenshots/landing.png" alt="The Saarthi home page: a fill-in sentence about the visitor beside a grid of 298 schemes, 6 of which fit" width="100%">

<p align="center"><sub>Each slip is a scheme. Change a word in the sentence and the real engine checks all 298 again.</sub></p>

<table>
  <tr>
    <td width="50%"><img src="assets/screenshots/reasons.png" alt="Atal Pension Yojana with each rule shown next to the visitor's answer"></td>
    <td width="50%"><img src="assets/screenshots/citizen-dashboard.png" alt="Citizen dashboard with matching schemes, document readiness and next steps"></td>
  </tr>
  <tr>
    <td><strong>Reasons, side by side</strong><br>Every rule appears next to the answer it was checked against.</td>
    <td><strong>A clear next step</strong><br>Matches, missing documents and applications on one page.</td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/screenshots/explorer.png" alt="Scheme catalogue with search, category and state filters"></td>
    <td width="50%"><img src="assets/screenshots/government-dashboard.png" alt="Government console showing delivery gaps by district, using sample data"></td>
  </tr>
  <tr>
    <td><strong>The whole catalogue</strong><br>Search by name, ministry or state, or type your situation.</td>
    <td><strong>A console for officials</strong><br>Delivery gaps, scheme performance and a policy lab, on sample data.</td>
  </tr>
</table>

**Try it without an account.** On the [citizen sign-in page](https://saarthi-welfare-intelligence.vercel.app/citizen/login), open a demo persona such as Ramesh, a farmer in Gujarat. The [government console](https://saarthi-welfare-intelligence.vercel.app/government/login) has demo roles too.

## What you can do

| For citizens | For officials | For operators |
| :--- | :--- | :--- |
| Build a Welfare Passport for yourself and your household | Compare eligible and reached people by district | Add and edit schemes and their rules |
| See what fits, what nearly fits, and why | Find where delivery falls short | Review schemes before they are published |
| Track documents and what is still missing | Test a rule change in the policy lab | Manage users and roles |
| Follow applications made on official portals | Export reports and look up applications | Read audit logs and system health |

The interface is available in English, हिन्दी, ગુજરાતી, मराठी, বাংলা, తెలుగు, தமிழ், ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ and ଓଡ଼ିଆ.

## How a decision is made

```mermaid
flowchart LR
    A[Your answers] --> C{Rule engine}
    B[298 schemes<br/>as rule trees] --> C
    C --> D[Result]
    D --> E[Reason for<br/>every rule]
    D --> F[Documents<br/>to gather]
    D --> G[Decision<br/>reference]
    style C fill:#F7B52C,stroke:#1C2260,color:#1C2260
    style D fill:#2E3AA8,stroke:#1C2260,color:#ffffff
```

Each scheme's conditions are stored as a rule tree. The engine walks it with three possible answers instead of two: **passed**, **failed** and **not enough data**. A blank income is never read as ₹0, and a missing answer never becomes a rejection.

| Result | What it means |
| :--- | :--- |
| `eligible` | Every rule passes |
| `partially_verified` | The encoded rules pass, and Saarthi lists the conditions you must confirm yourself |
| `nearly_eligible` | A threshold is narrowly missed, or one minor rule fails |
| `insufficient_data` | An answer is missing, and Saarthi says which one |
| `not_eligible` | A deciding rule fails |
| `informational_only` | The scheme has no encoded rules, so Saarthi describes it without judging |

Results carry a reference such as `DEC-PMKISAN-…`, taken from a SHA-256 hash of the inputs and the rule version. The same answers and the same rules always produce the same reference.

The optional assistant uses Gemini through a server-side function. It explains schemes in plain language and has no say in the result. The [trust model](docs/trust-model.md) sets out that boundary in full.

## Run it locally

You need a current LTS release of Node.js. No backend or API key is required: the catalogue, the engine and the demo personas all work on their own.

```bash
git clone https://github.com/404Vardan/saarthi-welfare-intelligence.git
cd saarthi-welfare-intelligence
npm install
npm run dev
```

<details>
<summary><strong>Turn on accounts, storage and the assistant</strong></summary>

<br>

1. Create a [Supabase](https://supabase.com) project and run the SQL files in the order given in [DEPLOYMENT.md](DEPLOYMENT.md).
2. Copy `.env.example` to `.env` and fill in your project values:

   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. For the assistant, store `GEMINI_API_KEY` as a Supabase secret and deploy the `ask-saarthi` function. Never put this key in `.env`.

</details>

### Tests

```bash
npm test
```

| Suite | Checks | Covers |
| :--- | :---: | :--- |
| Core engine | 91 | Operators, missing data, households, roles, access rules, decision references |
| Campus pilot | 120 | 30 schemes, each against 4 kinds of applicant |
| Regressions | 34 | Bugs fixed earlier, demo personas, landing page examples |

These tests show that the software follows the rules as encoded. They are not a legal certification of any scheme.

## Architecture

```mermaid
flowchart TB
    subgraph app [React app on Vercel]
        UI[Citizen, government and operations portals]
        ENG[Rule engine]
        CAT[Built-in scheme catalogue]
    end
    subgraph supa [Supabase]
        AUTH[Auth and roles]
        DB[(PostgreSQL with<br/>row-level security)]
        FILES[Private document storage]
        FN[Edge functions]
    end
    UI --> ENG
    CAT --> ENG
    UI --> AUTH --> DB
    UI --> FILES
    UI --> FN
    FN -. explains only .-> AI[Gemini]
    style ENG fill:#F7B52C,stroke:#1C2260,color:#1C2260
```

**Built with** React 18, Vite 6, React Router 6, Supabase, Gemini and plain CSS design tokens.

<details>
<summary><strong>Project layout</strong></summary>

```text
src/
├── engine/        Rule engine, scheme conditions, knowledge graph
├── api/           Scheme catalogue and data access
├── landing/       The live scheme check on the home page
├── pages/         Citizen, government, operations and public pages
├── components/    Shared interface and layouts
├── context/       Sign-in, language and scheme state
└── styles/        Design tokens and page styles
supabase/functions/  Assistant proxy and server-side evaluation
scripts/             Tests and catalogue tools
docs/                Technical documentation
```

</details>

## Documentation

| Read this | To learn about |
| :--- | :--- |
| [Eligibility engine](docs/eligibility-engine.md) | Rule trees, missing data and near misses |
| [Trust model](docs/trust-model.md) | What AI may and may not do |
| [Architecture](docs/architecture.md) | Layers, services and data flow |
| [Scheme registry](docs/scheme-registry.md) | How schemes are described and verified |
| [Knowledge graph](docs/knowledge-graph.md) | How people, households and schemes connect |
| [Security](docs/security.md) | Roles, row-level security and storage |
| [Testing](docs/testing.md) | What each suite checks |
| [Deployment](DEPLOYMENT.md) | Supabase and Vercel setup |
| [Research](docs/research.md) · [Roadmap](docs/roadmap.md) | The academic work, and what comes next |

## Contributing

Corrections to scheme rules are especially welcome. Each one needs an official source, such as a `gov.in` page or a gazette notification. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and report security problems privately as described in [SECURITY.md](SECURITY.md).

<details>
<summary><strong>Cite this project</strong></summary>

```bibtex
@software{Desai_Saarthi_NWIS_2026,
  author  = {Desai, Vardan},
  title   = {{NWIS: A Knowledge Graph-Based National Welfare Intelligence System for Citizen-Centric Governance and Policy Decision Support}},
  url     = {https://github.com/404Vardan/saarthi-welfare-intelligence},
  version = {2.0.0},
  year    = {2026}
}
```

</details>

## License

The code is released under the [MIT License](LICENSE). Saarthi is an independent academic project and is not affiliated with or endorsed by any government. Always confirm eligibility on the scheme's official portal. See [NOTICE.md](NOTICE.md) for the full notice on scheme data.

<br>

<p align="center">
  Made by <a href="https://github.com/404Vardan"><strong>Vardan Desai</strong></a>
</p>
