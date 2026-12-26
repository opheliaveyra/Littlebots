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
    put(roads,x,y,tx,ty)
# Residential-looking multi-tile building shells, with separately drawn doors and windows.
def house(x,y,w,h,roof,wall,name,room):
    # Use the roof-and-wall combinations demonstrated in Kenney's CC0 sample_map.
    # Each wing is a separate repeatable gable stamp, not a solid painted rectangle.
    roof_h=4
    first=(roof-4)
    parts=3 if w>=15 else 2
    starts=[x+(w*i)//parts for i in range(parts+1)]
    for n in range(parts):
        sx,ex=starts[n],starts[n+1]
        for j in range(roof_h):
            row=21 if j==0 else 23 if j==roof_h-1 else 22
            for xx in range(sx,ex):
                col=first if xx==sx else first+1 if xx==ex-1 else roof+1
                if j==roof_h-1 and sx<xx<ex-1:col=roof+1
                put(buildings,xx,y+j,col,row)
    # Render real wall border, doors and window sprites rather than inventing artwork.
    for j in range(roof_h,h):
        for i in range(w):
            col=(14 if i==0 else 16 if i==w-1 else 13) if j==h-1 else (17 if i==0 else 19 if i==w-1 else 18)
            put(buildings,x+i,y+j,col,15)
    cx=x+w//2
    put(above,cx-1,y+h-1,28,8);put(above,cx,y+h-1,29,8)
    for i in range(x+1,x+w-1,3):
        if abs(i-cx)<2:continue
        put(above,i,y+h-2,44,5)
    block(x,y,w,h,name)
    poi(cx,y+h,name,room,(x,y,w,h))
    put(decor,cx,y+h,6,0)
house(23,6,15,8,24,17,"教学楼",0)
house(5,10,12,8,17,17,"画室",1)
house(44,10,12,8,31,24,"点心屋",4)
house(6,26,12,7,38,17,"午睡室",3)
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
# Formal flower beds and ornamental bushes.
for x,y,w,h,fy in [(3,21,6,3,9),(15,22,6,3,12),(37,3,7,2,6),(50,3,9,3,9),(4,36,8,3,6),(53,37,7,3,12)]:
    patch(decor,x,y,w,h,2,fy);block(x,y,w,h,"花圃")
# Benches around the plaza, with central flower island left open on all sides.
for x,y in [(24,23),(36,23),(24,27),(36,27),(16,20),(45,20)]:
    put(above,x,y,18,4);put(above,x+1,y,18,4);block(x,y,2,1,"长椅")
patch(decor,29,24,4,3,2,9);block(29,24,4,3,"花坛")
# Trees are composed from two vertically aligned cells. Only trunks collide.
def tree(x,y,kind):
    if (x,y) in paths:return
    put(above,x,y-1,kind,10);put(above,x,y,kind,11);block(x,y,1,1,"树")
for x in range(2,62,3):
    if 27<=x<=34: continue
    tree(x,1,16 if x%2 else 13)
for y in range(5,42,3):
    tree(1,y,16 if y%2 else 13);tree(62,y,16 if y%2 else 13)
for x,y in [(18,4),(21,4),(40,5),(58,8),(20,10),(19,29),(22,32),(38,33),(39,38),(5,39),(19,41),(56,41),(58,22),(5,25),(3,19),(40,17),(20,16),(15,8),(47,7)]:
    tree(x,y,13 if (x+y)%3 else 15)
# Ground accents in the surrounding lawns.
blocked={(xx,yy) for o in objects for yy in range(o['y']//T,(o['y']+o['height'])//T) for xx in range(o['x']//T,(o['x']+o['width'])//T)}
for y in range(3,H-2):
    for x in range(3,W-3):
        if (x,y) in blocked or (x,y) in paths or above[y*W+x] or decor[y*W+x]:continue
        if rng.random()<.035:put(decor,x,y,rng.choice([28,29,30,31]),9)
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
