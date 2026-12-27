"""Original campus layout on Kenney's CC0 16px tileset; export Tiled JSON."""
import json
from pathlib import Path
import random

W, H, T, COLS = 64, 44, 16, 57
rng = random.Random(27)
ground, roads, decor, buildings, above = [[0]*(W*H) for _ in range(5)]
paths = set()
objects, portals, props = [], [], []
def tile(x,y): return y*COLS+x+1
def put(layer,x,y,tx,ty):
    if 0<=x<W and 0<=y<H: layer[y*W+x]=tile(tx,ty)
def rect(layer,x,y,w,h,tx,ty):
    for yy in range(y,y+h):
        for xx in range(x,x+w): put(layer,xx,yy,tx,ty)
def patch(layer,x,y,w,h,tx,ty):
    """Repeat the centre and keep the 3×3 autotile perimeter."""
    for j in range(h):
        for i in range(w):
            put(layer,x+i,y+j,tx+(0 if i==0 else 2 if i==w-1 else 1),ty+(0 if j==0 else 2 if j==h-1 else 1))
def path(x,y,w,h):
    paths.update((xx,yy) for yy in range(y,y+h) for xx in range(x,x+w))
def block(x,y,w=1,h=1,name=""):
    objects.append(dict(id=len(objects)+1,name=name,type="wall",x=x*T,y=y*T,width=w*T,height=h*T,rotation=0,visible=True))
def poi(x,y,name,room,bounds):
    portals.append(dict(id=200+room,name=name,type="room",x=x*T,y=y*T,width=T,height=T,rotation=0,visible=True,
                        properties=[dict(name="room",type="int",value=room),
                                    dict(name="building",type="string",value=",".join(map(str,bounds)))]))
for y in range(H):
    for x in range(W):
        put(ground,x,y,5,0 if rng.random()<.8 else 1)
# Main promenade, courtyard loop and five doors.
path(29,13,5,30)
path(11,18,40,3)
path(11,33,40,3)
path(49,18,3,15)
path(10,20,3,14)
path(24,22,15,7)
path(26,40,11,3)
path(46,36,5,5)

for x,y in paths:
    left=(x-1,y) in paths;right=(x+1,y) in paths;up=(x,y-1) in paths;down=(x,y+1) in paths
    tx=8 if left and right else 7 if not left else 9
    ty=10 if up and down else 9 if not up else 11
    # Sandstone walkways are calmer and more legible than the original muddy tracks.
    put(roads,x,y,tx,ty+12)
# Residential-looking multi-tile building shells, with separately drawn doors and windows.
def house(x,y,w,h,roof,wall,name,room):
    # Each space has its own colour and silhouette while keeping its old entrance.
    roof_h=4
    # Connected roof wings: angled top corners, uninterrupted flat eaves.
    parts=3 if room==0 else 2 if room in (1,3) else 1
    for part in range(parts):
        left=x+w*part//parts;right=x+w*(part+1)//parts
        for j in range(roof_h):
            for xx in range(left,right):
                edge=0 if xx==left else 2 if xx==right-1 else 1
                if j==0:
                    col=roof-4 if edge==0 else roof-3 if edge==2 else roof+1;row=21
                elif j==roof_h-1:
                    col=roof+edge;row=23
                else:
                    col=roof-4 if edge==0 else roof-3 if edge==2 else roof+1;row=22
                put(buildings,xx,y+j,col,row)
    cx=x+w//2
    # Roof windows and trim help distinguish the teaching rooms at a glance.
    if room==0:
        for i in [x+2,cx,x+w-3]:put(buildings,i,y+2,44,0)
    elif room==1:
        for i in [x+3,x+w-4]:put(buildings,i,y+2,45,0)
    elif room==3:
        for i in [x+3,x+w-4]:put(buildings,i,y+2,43,0)
    elif room==4:
        for i in [x+3,x+w-4]:put(buildings,i,y+2,42,0)
    for j in range(roof_h,h):
        for i in range(w):
            tx=wall if i==0 else wall+2 if i==w-1 else wall+1
            put(buildings,x+i,y+j,tx,16 if j==h-1 else 15)
    # Wide arched doorway and a different window rhythm for each building.
    put(above,cx-1,y+h-2,44,2);put(above,cx,y+h-2,45,2)
    put(above,cx-1,y+h-1,28,8);put(above,cx,y+h-1,29,8)
    windows=([x+2,x+5,x+w-5,x+w-2] if room==0 else [x+2,x+w-3])
    window=(45,4) if room==0 else (42,4) if room==1 else (41,4) if room==3 else (46,4)
    for i in windows:
        if abs(i-cx)<2:continue
        put(above,i,y+h-2,*window)
        if room==0:put(above,i,y+h-3,45,2)
    # Entrance-side planters make all buildings read as occupied, not identical sheds.
    for i in [cx-3,cx+2]:
        put(above,i,y+h-1,29 if room in (0,4) else 30,10)
    if room==1:
        for i in [x+1,x+w-2]:put(above,i,y+roof_h,51,3)
    if room==4:
        for i in [x+1,x+2,x+w-3,x+w-2]:put(above,i,y+roof_h,10+(i%2),2)
    block(x,y,w,h,name)
    poi(cx,y+h,name,room,(x,y,w,h))
    put(decor,cx,y+h,7,0)
house(23,6,15,8,24,17,"教学楼",0)
house(5,10,12,8,17,24,"画室",1)
house(44,10,12,8,31,17,"点心屋",4)
house(6,26,12,7,38,31,"午睡室",3)
# A top-down playground lawn with its own entrance, fenced on three sides.
patch(decor,42,25,16,9,2,15)
for x in range(42,58):
    put(above,x,25,48 if x==42 else 50 if x==57 else 49,23);block(x,25)
for y in range(26,34):
    put(above,42,y,45,23 if y==26 else 24);put(above,57,y,45,24);block(42,y);block(57,y)
# The two small playing sand-pits use the same terrain tiles as the road.
patch(decor,44,27,4,4,7,21);patch(decor,51,27,5,4,7,21)
# Play blocks and colourful flowers are existing CC0 props, not large background pictures.
for i,(x,y,idx) in enumerate([(44,29,6),(46,30,1),(52,29,2),(54,30,3)]):
    props.append(dict(id=600+i,name="玩具",type="decoration",gid=2000+idx,x=x*T,y=y*T,width=32,height=32,rotation=0,visible=True))
    block(x,y-1,2,1,"玩具")
for x in [44,46,51,53,55]:put(decor,x,32,28,9)
poi(49,34,"积木操场",2,(42,25,16,9))
# Lily pond and quiet garden; water is a blocked terrain.
patch(decor,3,3,12,5,2,0);block(3,3,12,5,"池塘")
for x,y in [(6,5),(11,4),(7,6)]:put(above,x,y,1,1)
# A small lakeside garden: bench, flowers and a stone sitting terrace.
patch(decor,3,8,12,2,7,15)
for x,y in [(4,8),(12,8)]:
    put(above,x,y,18,4);put(above,x+1,y,18,4);block(x,y,2,1,"池边长椅")
for x,y in [(3,9),(14,9),(16,6),(15,4)]:
    put(above,x,y,24,9);block(x,y,1,1,"湖边灌木")
# Formal flower beds and ornamental bushes.
for x,y,w,h,fy in [(3,21,6,3,9),(15,22,6,3,12),(37,3,7,2,6),(50,3,9,3,9),(4,36,8,3,6),(53,37,7,3,12)]:
    patch(decor,x,y,w,h,2,fy);block(x,y,w,h,"花圃")
# Benches around the plaza, with central flower island left open on all sides.
for x,y in [(24,23),(36,23),(24,27),(36,27),(16,20),(45,20)]:
    put(above,x,y,18,4);put(above,x+1,y,18,4);block(x,y,2,1,"长椅")
# Tiled courtyard and decorative fountain, with a walkable loop around it.
patch(roads,24,22,15,7,7,15)
patch(decor,29,24,4,3,2,3);block(29,24,4,3,"喷泉")
put(above,30,25,1,4);put(above,31,25,1,3)
for x,y in [(28,23),(33,23),(28,27),(33,27)]:put(decor,x,y,28 if x==28 else 30,9)
# Tiny picnic lawn and raised vegetable beds north of the playground.
patch(decor,44,4,4,3,2,15)
for x,y in [(44,4),(47,6),(43,7),(48,7)]:
    put(above,x,y,22,10);block(x,y,1,1,"绿植")
for x,y in [(40,7),(41,7),(40,8),(41,8)]:put(decor,x,y,0,6)
# A low welcome fence with opening matching the existing spawn and promenade.
for x in range(23,39):
    if 29<=x<=33:continue
    put(above,x,40,48 if x in (23,34) else 50 if x in (28,38) else 49,23);block(x,40,1,1,"入口围栏")
for x in (28,34):
    put(above,x,39,24,10);block(x,39,1,1,"入口花盆")
# Trees are composed from two vertically aligned cells. Only trunks collide.
def tree(x,y,kind):
    if (x,y) in paths:return
    put(above,x,y-1,kind,10);put(above,x,y,kind,11);block(x,y,1,1,"树")
for x in range(2,62,3):
    if 27<=x<=34: continue
    tree(x,1,16 if x%3 else 15)
for y in range(5,42,3):
    tree(1,y,16 if y%2 else 13);tree(62,y,16 if y%2 else 13)
for x,y in [(18,4),(21,4),(40,5),(58,8),(20,10),(19,29),(22,32),(38,33),(39,38),(5,39),(19,41),(56,41),(58,22),(5,25),(3,19),(40,17),(20,16),(15,8),(47,7),(8,40),(12,40),(17,38),(42,38),(46,42),(59,39),(3,15),(4,13),(59,12),(60,15),(20,5),(39,2),(55,6)]:
    tree(x,y,13 if (x+y)%3 else 15)
# A few informal flower clusters and leafy shrubs rather than identical rectangles.
for x,y,tx,ty in [(16,37,24,10),(18,37,25,10),(21,39,23,9),(23,38,24,9),(38,40,25,9),(43,39,23,9),(57,35,24,9),(59,35,25,10),(23,4,24,10),(25,4,25,10),(4,2,23,9),(56,6,23,9),(59,6,24,10)]:
    if (x,y) not in paths and not above[y*W+x] and not buildings[y*W+x] and not decor[y*W+x]:
        put(above,x,y,tx,ty);block(x,y,1,1,"灌木")
# Ground accents in the surrounding lawns.
blocked={(xx,yy) for o in objects for yy in range(o['y']//T,(o['y']+o['height'])//T) for xx in range(o['x']//T,(o['x']+o['width'])//T)}
for y in range(3,H-2):
    for x in range(3,W-3):
        if (x,y) in blocked or (x,y) in paths or above[y*W+x] or decor[y*W+x]:continue
        if rng.random()<.065:put(decor,x,y,rng.choice([28,29,30,31]),9)
# Keep the perimeter impassable, reserving edge links for future campus levels.
block(0,0,W,1,"边界");block(0,H-1,W,1,"边界");block(0,0,1,H,"边界");block(W-1,0,1,H,"边界")
spawn=dict(id=500,name="校园入口",type="spawn",x=31*T,y=41*T,width=T,height=T,rotation=0,visible=True)
layers=[]
for i,(name,data) in enumerate([("Ground",ground),("Roads",roads),("Decor",decor),("Buildings",buildings),("Above",above)],1):
    layers.append(dict(id=i,name=name,type="tilelayer",width=W,height=H,x=0,y=0,visible=True,opacity=1,data=data))
for i,(name,data) in enumerate([("Collision",objects),("Portals",portals),("Spawn",[spawn]),("Props",props)],6):
    layers.append(dict(id=i,name=name,type="objectgroup",draworder="topdown",visible=name!="Collision",opacity=1,x=0,y=0,objects=data))
m=dict(type="map",version="1.10",tiledversion="1.10.2",orientation="orthogonal",renderorder="right-down",infinite=False,
       width=W,height=H,tilewidth=T,tileheight=T,nextlayerid=10,nextobjectid=604,layers=layers,
       properties=[dict(name="title",type="string",value="小机幼儿园 · 第一站"),dict(name="world",type="string",value="littlebots-school")],
       tilesets=[dict(firstgid=1,name="Kenney Roguelike",image="kenney-roguelike.png",imagewidth=968,imageheight=526,
                      tilewidth=T,tileheight=T,columns=COLS,tilecount=COLS*31,margin=0,spacing=1),
                 dict(firstgid=2000,name="Littlebots toys",image="../toys.png",imagewidth=288,imageheight=32,tilewidth=32,tileheight=32,columns=9,tilecount=9,margin=0,spacing=0)])
Path("static/world/campus.json").write_text(json.dumps(m,ensure_ascii=False,separators=(",",":"))+"\n")
