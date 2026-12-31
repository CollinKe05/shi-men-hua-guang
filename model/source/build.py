"""Generate the external GLB, GIS layers, and landmark positions."""
from siteplan import *
from sports import sports
from entrance import entrance
from academic import academic
from living import living
from water import water
from landscape import landscape,greenery,trim_canopies
from monuments import monuments
from rooms import project
from riverfront import bank_walk
from district import neighborhood
from wildlife import wildlife
from streetscape import parking,gate_trees
def main():
 import time,subprocess
 subprocess.run(['node','tools/texture-maps.mjs'],cwd=ROOT,check=True)
 start=time.monotonic()
 for f in [terrain,sports,entrance,academic,living,water,monuments,landscape,bank_walk,wildlife,parking,project,greenery,gate_trees,trim_canopies,neighborhood,savegeo,saveglb]:
  f()
  print(f.__name__,round(time.monotonic()-start,2),'seconds',flush=True)
if __name__=='__main__':main()
