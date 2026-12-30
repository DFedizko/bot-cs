# docs

Business rules that the official documentation doesn't tell: how CSGOEmpire really behaves, what makes a CS2 item rare, and how our own bot must behave. It also draws how each flow of the bot runs. Contracts, endpoints and fields that the official docs already explain don't belong here.

| Folder        | Holds                                                            |
| ------------- | ---------------------------------------------------------------- |
| `csgoempire/` | How the marketplace behaves beyond its API docs                  |
| `cs2/`        | Knowledge about the game's items, such as rare seeds             |
| `bot-rules/`  | How our bot must behave, and why: the owner's business decisions |
| `flows/`      | One diagram per flow of the bot: start, stop, commands, events   |

## How to write a rule

- **Every rule has its date and hour, in UTC**: `YYYY-MM-DD HH:MM UTC`. It is when the behaviour was seen or confirmed, not when the file was edited. Never guess it: find it in the logs, or ask.
- Rules checked together, such as the rows of one table, may share one **Checked** line right above them.
- **Every rule has its source**: production, a check of the real account, CSGOEmpire's support, its help centre, or the owner's decision.
- One rule, one row or bullet, in plain words: what happens, then what it means for the bot when that isn't obvious.
- Write what was seen once as seen once. Put doubts in the file's **Not confirmed** section, never among the rules.
- When a rule changes, correct it in place with the new date and hour. Don't keep two versions.
- Before adding a rule, search for one that already covers it.
- One file per subject, named after it. Add a new folder to the table above.
- The repository is public: no support conversations, trade or account ids, names, links to trades, balances or secrets.

## How to write a flow

- **One file per flow** in `flows/`, for every flow, reconciler, cron, job or timer. The change that adds, changes or removes one updates its file and the index in [`flows/README.md`](flows/README.md).
- Copy the shape of an existing file: one sentence, a table (starts when, repeats, stops when), one Mermaid diagram with every command, query and event in order, what happens when something fails, and the code's folder.
- Write what the code does today, not what is planned. Business rules stay in `bot-rules/`; link to them. A flow needs no date: the code is its source.
