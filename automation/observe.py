"""Build the public, bounded release index. No release notes or user details."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

REPO = 'balanx-group/balanx-proofpath'
BRANCH = 'codex/proofpath-evidence'
ROOT = '/repos/' + REPO
HERE = Path(__file__).resolve().parent
PIN = 'd9d1086e3dbfce6ab90da92f64bae402bbc8f32094f355c0df90c1f55b763621'


def check(ok):
    if not ok:
        raise ValueError('Evidence validation failed')


def dump(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=True)


def digest(value):
    return hashlib.sha256(dump(value).encode()).hexdigest()


def api(suffix):
    result = subprocess.run(['gh', 'api', ROOT + suffix], timeout=25, capture_output=True)
    check(result.returncode == 0 and len(result.stdout) <= 4_194_304)
    return json.loads(result.stdout)


def release(row):
    tag = row['tag_name']
    check(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,127}', tag) and '..' not in tag)
    check(type(row['id']) is int and row['id'] > 0 and row['draft'] is False)
    check(type(row['prerelease']) is bool and row['html_url'] == 'https://github.com/' + REPO + '/releases/tag/' + tag)
    check(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', row['published_at']))
    assets = []
    for item in row['assets'][:32]:
        if (item.get('state') == 'uploaded' and re.fullmatch('sha256:[a-f0-9]{64}', item.get('digest') or '')
                and type(item.get('size')) is int and item['size'] >= 0
                and re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,160}', item['name'])):
            assets.append(dict(name=item['name'], bytes=item['size'], sha256=item['digest'][7:]))
    return dict(tag=tag, id=row['id'], published_at=row['published_at'], prerelease=row['prerelease'], assets=assets)


def index():
    info = api('')
    check(info['full_name'] == REPO and info['id'] == 1432883906 and
          info['private'] is False and info['visibility'] == 'public')
    rows = api('/releases?per_page=50')
    check(type(rows) is list and len(rows) < 50)
    records = [release(r) for r in rows if r.get('draft') is False and r.get('published_at')]
    by_tag = {r['tag']: r for r in records}
    check(len(by_tag) == len(records))
    latest = None
    if any(not r['prerelease'] for r in records):
        item = release(api('/releases/latest'))
        check(item == by_tag.get(item['tag']) and not item['prerelease'])
        latest = item['tag']
    return dict(repository=REPO, repository_id=info['id'], visibility='public',
                latest=latest, releases=records)


def inputs():
    files = ['scenarios.json','benchmark.py','partner_checks.py','partner_exports.py',
             'automation/graph.py','automation/run-graph.sh']
    return digest({p:hashlib.sha256((HERE.parent/p).read_bytes()).hexdigest() for p in files})


def stage():
    check(os.environ['GITHUB_REPOSITORY'] == REPO)
    base = dict(schema='proofpath-event-1', index=index(), source_commit=os.environ['SOURCE_COMMIT'],
                run_id=int(os.environ['GITHUB_RUN_ID']), inputs=inputs(),
                observed_at=dt.datetime.now(dt.timezone.utc).isoformat())
    check(re.fullmatch('[0-9a-f]{40}', base['source_commit']))
    old = Path('previous.json')
    # Daily reconciliation only reuses an exact public result. Changed inputs or releases trigger Neo4j.
    if old.is_file():
        previous = json.loads(old.read_bytes())
        if (previous.get('inputs') == base['inputs'] and previous.get('index') == base['index']
                and previous.get('schema') == base['schema'] and digest(previous.get('graph',{}).get('rows')) == PIN
                and previous['graph']['writes'] == 0 and os.environ['GITHUB_EVENT_NAME'] == 'schedule'):
            base['graph'] = previous['graph']
    Path('observation.json').write_text(dump(base))


def finish():
    data = json.loads(Path('observation.json').read_text())
    if 'graph' not in data:
        data['graph'] = dict(json.loads(Path('graph-result.json').read_text()), run_id=data['run_id'])
    g = data['graph']
    check(g['engine'] == 'Neo4j Community' and g['writes'] == 0 and g['rows_sha256'] == digest(g['rows']) == PIN)
    check(g['dataset_sha256'] == '03507aca77a3028f35f2c387805d0992d43aa968c919fd9d51ef6b0fd43de6a9')
    result = dump(data)
    check(len(result) <= 65536)
    print(result)


if __name__ == '__main__':
    if sys.argv[1:] == ['stage']:
        stage()
    elif sys.argv[1:] == ['finish']:
        finish()
    else:
        raise SystemExit('Expected stage or finish')
