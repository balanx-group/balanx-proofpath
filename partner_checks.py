"""Only the checked-in public scenarios can enter a ProofPath partner evaluation."""
import json
from pathlib import Path
import partner_exports as exports

def fixture():
    source = Path(__file__).with_name('scenarios.json')
    if source.is_symlink() or not source.is_file():
        raise ValueError("Expected the checked-in regular fixture")
    files = exports.build(exports.load_dataset(source))
    return tuple([json.loads(row) for row in files[name].splitlines()]
                 for name in ('decisions.jsonl', 'evidence.jsonl'))

def links(events):
    return sorted((event['event_id'], key) for event in events
                  for key in event['selected_evidence_keys'])

def verify_readback(events, evidence, references):
    expected, records = fixture()
    def exact(rows):
        return sorted(exports.canonical(row) for row in rows)
    if exact(events) != exact(expected) or exact(evidence) != exact(records):
        raise ValueError('Round-trip record mismatch')
    if sorted(references) != links(expected):
        raise ValueError('Missing, extra, duplicate or foreign evidence link')
    return {'decisions': len(expected), 'evidence': len(records), 'references': len(references)}
