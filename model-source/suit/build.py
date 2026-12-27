import sys; sys.path.insert(0, '/home/user/suit2')
exec(open('/home/user/suit2/model.py').read())
if '--quick' not in sys.argv: shade(24 if LITE else 36)
save(sys.argv[1], {'rest': {n: Q[n].tolist() for n in NM}})
