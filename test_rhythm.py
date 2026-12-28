"""Exercise the local backend without touching a real garden."""
import os, tempfile, json
from unittest.mock import patch

def run():
    with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, GARDEN_DATA=tmp):
        import server as g
        with patch.object(g,'now',return_value=1700000000) as clock:
            w=g.initial()
            g.issue(w)
            k=w['kids']['1']
            k['name']='小云'
            g.arrive(w,k)
            w['phase']=6  # a pre-upgrade save
            clock.return_value+=1800
            g.tick(w)
            assert k['here'] and w['phase']==0
            g.step(w,k,'看书')
            g.step(w,k,'看书')
            g.step(w,k,'回信','private')
            assert len(w['pieces'])==1 and 'private' not in json.dumps(g.quilt(w))
            g.leave(w,k,'接走','家长')
            g.arrive(w,k)
            assert k['days']==1 and k['stitches']==['书页']
            g.step(w,k,'搭积木')
            clock.return_value=g.cutoff(w)
            g.tick(w)
            assert not k['here']
            w=json.loads(json.dumps(w))
            k=w['kids']['1']
            g.arrive(w,k)
            g.step(w,k,'看书')
            g.step(w,k,'玩玩具',g.TOYS[0])
            q=g.view(w,k)['quilt']
            assert q['number']==2 and not q['pieces']
            assert [p['day'] for p in q['last']['pieces']]==[1,1,2,2]
            print('PASS local rhythm, legacy save, privacy, re-entry, shared quilt')

if __name__=='__main__':run()
