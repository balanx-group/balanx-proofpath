import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parent))
import graph
import observe


class Tests(unittest.TestCase):
    def test_pins_and_readback(self):
        cases, records = graph.fixture()
        rows = []
        for c in cases:
            keys = [r['k'] for r in records if r['c'] == c['c']]
            rows.append(dict(scenario=c['c'], action=c['a'], records=len(keys),
                             citations=[k for k in c['refs'] if k in keys]))
        self.assertEqual(graph.verify(rows), observe.PIN)
        rows[0]['citations'][0] = records[-1]['k']
        with self.assertRaises(ValueError):
            graph.verify(rows)

    def test_no_untrusted_query_input(self):
        for x in [dict(path='test'), dict(query='test'), 'a b', ['..'], 'bad;value']:
            with self.assertRaises(ValueError):
                graph.literal(x)

    def test_wrong_repo(self):
        with patch.object(observe,'api',return_value={'full_name':'other/name'}):
            with self.assertRaises(ValueError):
                observe.index()

    def test_missing_or_moved_releases(self):
        repo = dict(full_name=observe.REPO, id=1432883906, private=False, visibility='public')
        with patch.object(observe,'api',side_effect=[repo, []]):
            self.assertIsNone(observe.index()['latest'])
        row=dict(id=1,tag_name='v1',draft=False,prerelease=False,assets=[],
                 html_url='https://github.com/'+observe.REPO+'/releases/tag/v1',
                 published_at='2026-12-30T00:00:00Z')
        with patch.object(observe,'api',side_effect=[repo, [row], dict(row,id=2)]):
            with self.assertRaises(ValueError):
                observe.index()
        with self.assertRaises(ValueError):
            observe.release(dict(row,tag_name='../wrong'))
        self.assertEqual(observe.release(dict(row,body='not public in output')),observe.release(row))


if __name__ == '__main__':
    unittest.main()
