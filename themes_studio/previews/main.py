import multiprocessing as mp
from collections.abc import Sequence
from typing import Any

from utils import some_magic

# savoir ce que tu veux.
class MI77:
    def __init__(self, lab: object):
        self.lab = lab

    @staticmethod
    def inspirations() -> Any:
        return "building interesting software."

    def experiments(self) -> Sequence[Any]:
        with mp.Pool(processes=7) as pool:
            experimentations = pool.map(
                some_magic, self.lab
            )
        return experimentations
