"""Fixed synthetic graph evaluation for the isolated offline test container only."""
import json
import subprocess
from partner_checks import fixture, links, verify_readback
from partner_exports import canonical


def evaluate():
    events, records = fixture()
    def rows(source, key):
        return [{'id': r[key], 'scenario': r['scenario_id'], 'dataset': r['dataset_sha256'],
                 'payload': canonical(r).decode().encode().hex()} for r in source]

    def literal(items):
        # All identifiers and payloads are hex. Scenario names are pinned by fixture().
        import re
        if not all(re.fullmatch('[A-Za-z0-9_-]+', v) for item in items for v in item.values()):
            raise ValueError('Unexpected identifier')
        return '[' + ','.join('{' + ','.join(k + ":'" + v + "'" for k, v in item.items())
                              + '}' for item in items) + ']'

    def run(query):
        output = subprocess.run(['docker', 'exec', '-i', 'proofpath-graph-e2e',
                                 'cypher-shell', '--format', 'plain', '--fail-fast'],
                                input=query, text=True, capture_output=True, timeout=60)
        if output.returncode:
            raise ValueError('Local graph execution failed: ' + output.stderr[:175])
        return output.stdout

    # Reject reuse of an unrelated container, exposed network, or unpinned engine.
    state = json.loads(subprocess.check_output(['docker','inspect','proofpath-graph-e2e']))[0]
    if (state['HostConfig']['NetworkMode'] != 'none' or state['Config']['Image'] != 'neo4j:5.26-community'
            or state['HostConfig']['Binds'] or state['HostConfig']['PortBindings']
            or state['Config']['Labels'].get('proofpath.fixture') != 'public-synthetic-v1'):
        raise ValueError('Requires isolated ProofPath fixture container')
    # No file, remote connection or custom query arguments.
    result = run("""
    UNWIND %s AS row
    MERGE (d:ProofPathDecision {event_id:row.id})
    SET d.scenario_id=row.scenario, d.dataset_sha256=row.dataset, d.payload_hex=row.payload;
    UNWIND %s AS row
    MERGE (e:ProofPathEvidence {evidence_key:row.id})
    SET e.scenario_id=row.scenario, e.dataset_sha256=row.dataset, e.payload_hex=row.payload;
    UNWIND %s AS ref
    MATCH (d:ProofPathDecision {event_id:ref.event}), (e:ProofPathEvidence {evidence_key:ref.key})
    WHERE d.dataset_sha256=e.dataset_sha256 AND d.scenario_id=e.scenario_id
    MERGE (d)-[:CITES]->(e);
    MATCH (d:ProofPathDecision) RETURN 'D:'+d.event_id+':'+d.scenario_id+':'+d.dataset_sha256+':'+d.payload_hex AS item
    UNION ALL MATCH (e:ProofPathEvidence) RETURN 'E:'+e.evidence_key+':'+e.scenario_id+':'+e.dataset_sha256+':'+e.payload_hex AS item
    UNION ALL MATCH (d:ProofPathDecision)-[:CITES]->(e:ProofPathEvidence)
    RETURN 'R:'+d.event_id+':'+e.evidence_key AS item;
    """ % (literal(rows(events,'event_id')),literal(rows(records,'evidence_key')),
           literal([dict(event=e,key=k) for e,k in links(events)])))
    decisions, evidence, citations = [], [], []
    for line in result.splitlines():
        if line.strip() in ('item', ''):
            continue
        kind, identifier, *parts = json.loads(line).split(':')
        if kind == 'R':
            citations.append((identifier, *parts))
            continue
        scenario, dataset, encoded = parts
        row = json.loads(bytes.fromhex(encoded))
        key = {'D': 'event_id','E': 'evidence_key'}[kind]
        if (identifier, scenario, dataset) != (row[key],row['scenario_id'],row['dataset_sha256']):
            raise ValueError('Mutated graph identity')
        (decisions if kind=='D' else evidence).append(row)
    return verify_readback(decisions,evidence,citations)


if __name__ == '__main__':
    print(evaluate())
