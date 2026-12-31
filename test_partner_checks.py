import unittest
from partner_checks import fixture, links, verify_readback


class PartnerReadback(unittest.TestCase):
    def test_readback(self):
        events, evidence = fixture()
        refs = links(events)
        self.assertEqual(verify_readback(events[::-1], evidence[::-1], refs[::-1]),
                         dict(decisions=16, evidence=60, references=21))

    def test_malformed(self):
        events, evidence = fixture()
        refs = links(events)
        for bad in [refs[:-1], refs + refs[:1], [(refs[0][0], 'foreign')] + refs[1:]]:
            with self.assertRaises(ValueError):
                verify_readback(events, evidence, bad)
        for bad in [events[:-1], events + events[:1], [dict(events[0], outcome_verified='true')] + events[1:]]:
            with self.assertRaises(ValueError):
                verify_readback(bad, evidence, refs)
        with self.assertRaises(ValueError):
            verify_readback(events, evidence[:-1] + evidence[:1], refs)
