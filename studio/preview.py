"""Rebuild the approved film without staging, publishing or changing history."""
import argparse
from pathlib import Path
from cinema_catalog import APPROVED, plan
from cinema_pipeline import render


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    folder=parser.parse_args().folder
    folder.mkdir(parents=True,exist_ok=False)
    spec={'topic_slug':APPROVED}
    spec['direction']=plan(spec,folder/'history.json')
    render(spec,folder/'master.mp4',folder/'delivery.mp4',ledger=folder/'history.json')


if __name__=='__main__':
    main()
