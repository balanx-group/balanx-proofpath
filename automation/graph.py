"""No caller data, network, mounts, imports from backups or database mutations."""
import csv
import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PINS = {
    'benchmark.py': '2b758c2b6cfbf528289bb44acac822e8afcfe0914022cf7de95e498676858489',
    'partner_exports.py': '7e5df26a491ad8abac78510322ad69ac60fa35423db3ba917c9ec802e84c8541',
    'partner_checks.py': 'fc660d46ec2689ea6197b61f441d0f3056d63d0fcf366e2fa6850fe85f348be4',
    'scenarios.json': '03507aca77a3028f35f2c387805d0992d43aa968c919fd9d51ef6b0fd43de6a9',
}
IMAGE = 'neo4j@sha256:1d8d184679210c332c1ce719bc6b4d17dbed03ee80c419d0c10296fe6ecf3fd5'
NAME = 'proofpath-read-only'
EXPECTED = 'd9d1086e3dbfce6ab90da92f64bae402bbc8f32094f355c0df90c1f55b763621'


def require(ok):
    if not ok:
        raise ValueError('Fixed public fixture validation failed')


def fixture():
    for name, pin in PINS.items():
        source = ROOT / name
        require(source.is_file() and not source.is_symlink()
                and hashlib.sha256(source.read_bytes()).hexdigest() == pin)
    sys.path.insert(0, str(ROOT))
    from partner_checks import fixture as load
    events, evidence = load()
    cases = [dict(c=e['scenario_id'], a=e['decision']['action'],
                  refs=sorted(k[:16] for k in e['selected_evidence_keys'])) for e in events]
    records = [dict(c=e['scenario_id'], k=e['evidence_key'][:16]) for e in evidence]
    require(len(cases) == 16 and len(records) == len({r['k'] for r in records}) == 60)
    return cases, records


def literal(value):
    if isinstance(value, list):
        return '[' + ','.join(map(literal, value)) + ']'
    if isinstance(value, dict):
        require(set(value) in ({'c', 'a', 'refs'}, {'c', 'k'}))
        return '{' + ','.join(k + ':' + literal(v) for k, v in value.items()) + '}'
    require(isinstance(value, str) and re.fullmatch(r'[a-zA-Z0-9_]+', value))
    return "'" + value + "'"


def verify(rows):
    digest = hashlib.sha256(json.dumps(rows, separators=(',', ':'), sort_keys=True).encode()).hexdigest()
    require(digest == EXPECTED)
    return digest


def run():
    require(sys.flags.isolated and sys.dont_write_bytecode and len(sys.argv) == 1)
    cases, records = fixture()
    state = json.loads(subprocess.check_output(['docker', 'inspect', NAME]))[0]
    cfg, host = state['Config'], state['HostConfig']
    require(host['NetworkMode'] == 'none' and cfg['Image'] == IMAGE and not host["Binds"]
            and not host['PortBindings'] and not host['Privileged']
            and cfg['Labels'].get('proofpath.fixture') == 'github-public-v1'
            and 'NEO4J_server_databases_default__to__read__only=true' in cfg['Env'])
    query = ('UNWIND ' + literal(cases) + ' AS d\nWITH d, [r IN ' + literal(records)
             + ' WHERE r.c = d.c | r.k] AS localKeys\n'
             "RETURN d.c AS scenario, d.a AS action, reduce(s='', k IN [k IN d.refs WHERE k IN localKeys | k] | s + k) AS citations, size(localKeys) AS records ORDER BY scenario;\n")
    out = subprocess.run(['docker', 'exec', '-i', state['Id'], 'cypher-shell', '--format',
                          'plain', '--fail-fast', '--access-mode', 'read'], input=query, text=True,
                         capture_output=True, timeout=45)
    require(out.returncode == 0)
    table = csv.reader(out.stdout.splitlines(), skipinitialspace=True)
    require(next(table) == ['scenario', 'action', 'citations', 'records'])
    rows = []
    for scenario, action, refs, count in table:
        require(len(refs) % 16 == 0 and re.fullmatch('[a-f0-9]*', refs))
        rows.append(dict(action=action, citations=re.findall('.{16}', refs),
                         records=int(count), scenario=scenario))
    print(json.dumps(dict(engine='Neo4j Community', observed_at=datetime.datetime.now(
        datetime.timezone.utc).isoformat(), rows_sha256=verify(rows), dataset_sha256=PINS['scenarios.json'],
        rows=rows, writes=0), separators=(',', ':')))


if __name__ == '__main__':
    run()
