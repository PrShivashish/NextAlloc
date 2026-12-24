"""Single-use Render startup helper. No public endpoint, exports or row data in logs."""
import hashlib
import os
import subprocess
import sys
import tempfile
import time
import psycopg2
from psycopg2 import sql

def ident(name):
    return sql.Identifier('public', name)

def names(cur, kind):
    cur.execute("""select relname from pg_class where relnamespace='public'::regnamespace
                   and relkind=%s order by relname collate "C" """, (kind,))
    return [r[0] for r in cur.fetchall()]

def inventory(c):
    result = {}
    for table in names(c, 'r'):
        c.execute(sql.SQL("select to_jsonb(t)::text from {} t").format(ident(table)))
        rows = sorted(hashlib.sha256(r[0].encode()).digest() for r in c)
        result[table] = (len(rows), hashlib.sha256(b''.join(rows)).digest())
    seq = {}
    for name in names(c, 'S'):
        c.execute(sql.SQL('select last_value,is_called from {}').format(ident(name)))
        seq[name] = c.fetchone()
    c.execute("""select relname,relkind from pg_class where relnamespace='public'::regnamespace
                 and relkind in ('i','v','m','p','f')""")
    return result, seq, sorted(c.fetchall())

def pg(binary, env, args):
    subprocess.run([binary] + args, env=dict(env, PATH=os.environ["PATH"]),
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=100, check=True)

def transfer(source, target, marker):
    with psycopg2.connect(**{k[2:].lower():v for k,v in source.items()}) as db:
        dst = psycopg2.connect(**{k[2:].lower():v for k,v in target.items()})
        dst.autocommit = True
        a, b = db.cursor(), dst.cursor()
        for cursor in [a,b]:
            cursor.execute("set timezone to 'UTC'")
        if names(b,'r') or names(b,'S'):
            raise RuntimeError("destination occupied")
        tables = names(a,'r')
        if 'flyway_schema_history' not in tables:
            raise RuntimeError("unexpected schema")
        a.execute("set local lock_timeout='10s'")
        a.execute(sql.SQL('lock table {} in share mode').format(sql.SQL(',').join(map(ident,tables))))
        print('Locked source for consistent transfer',flush=True)
        before = inventory(a)
        with tempfile.TemporaryDirectory() as d:
            file = d+'/copy.dump'
            pg("pg_dump",source,['-Fc','--no-owner','--no-acl','--no-publications','--no-subscriptions','--lock-wait-timeout=8s','-f',file])
            pg("pg_restore",target,['--no-owner','--no-acl','--single-transaction','--exit-on-error','--dbname',target['PGDATABASE'],file])
        if before != inventory(b) or before != inventory(a):
            raise RuntimeError('verification failed')
        print('TRANSFER VERIFIED',len(tables),'tables',sum(x[0] for x in before[0].values()),'rows',len(before[1]),'sequences',len(before[2]),'indexes/views',flush=True)
        dst.close()
        if marker:
            with open(marker,'x') as f:
                f.write('verified')
            # While Render switches instances, block writes on the old service.
            # Release only after its application connections have drained.
            quiet = 0
            started = time.monotonic()
            while quiet < 6:
                time.sleep(5)
                a.execute('select pg_stat_clear_snapshot()')
                a.execute("""select count(*) from pg_stat_activity where datname=current_database()
                    and usename=current_user and pid<>pg_backend_pid() and backend_type='client backend'""")
                quiet = 0 if a.fetchone()[0] or time.monotonic()-started < 210 else quiet+1
            print('Source sessions drained',flush=True)

if __name__=='__main__':
    def config(prefix):
        return {'PG'+k:os.environ[prefix+v] for k,v in
                [('HOST','HOST'),('USER','USER'),('PASSWORD','PASSWORD'),('DATABASE','NAME')]}
    src, dst = config('DB_'),config('TARGET_')
    if not dst['PGHOST'].endswith('.ap-southeast-1.aws.neon.tech') or dst['PGDATABASE']!='nextalloc':
        sys.exit('Wrong destination')
    dst.update(PGSSLMODE='verify-full',PGSSLROOTCERT='/etc/ssl/certs/ca-certificates.crt')
    try:
        transfer(src,dst,sys.argv[1])
    except Exception as error:
        print('Transfer halted:',type(error).__name__,getattr(error,'pgcode',''),getattr(error,'returncode',''),flush=True)
        sys.exit(1)
