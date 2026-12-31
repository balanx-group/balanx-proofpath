# ProofPath public evidence

The release workflow checks the public repository identity and published releases. On a release event, a relevant main branch change or a manual run, it starts an empty, network-isolated Neo4j Community database and reopens it read-only before supplying the fixed public examples. No user input, external database credentials or graph writes are needed. The join checks 16 decisions against 60 public example records. The result must match the expected digest.

A daily reconciliation checks for missed release changes. An unchanged index and identical inputs retain the previous graph timestamp and run ID. The publisher updates only proofpath.json on codex/proofpath-evidence using the previous file revision. The read-only verification job and the publishing job have separate permissions.

A failed check leaves the previous observation untouched. Inspect the failed step before rerunning on main. Review the public inputs and expected result before updating any pin. The index rejects 50 or more releases and exports at most 32 eligible assets per release. Only the original pinned GitHub examples may enter the graph check. Never supply archived or restored data.
