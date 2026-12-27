"""Generate the external GLB, GIS layers, and landmark positions."""
from siteplan import *
from sports import sports
from entrance import entrance
from academic import academic
from living import living
from water import water
from landscape import landscape
def main():
 import time
 start=time.monotonic()
 for f in [terrain,sports,entrance,academic,living,water,landscape,savegeo,saveglb]:
  f()
  print(f.__name__,round(time.monotonic()-start,2),'seconds',flush=True)
if __name__=='__main__':main()
