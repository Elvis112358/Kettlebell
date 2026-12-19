from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from hashlib import sha256
import subprocess, sys

here = Path(__file__).resolve().parent
url = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
files = {
    '3dobjs/base.obj': '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c',
    'rigs/default.mhskel': '99f179bce0aa850b45d4191a1d0d234c5851f881c057439470ded3bddf729a24',
    'rigs/default_weights.mhw': '0f3641d651ae3d00ad6b4ccee43142edb109d3bd909d27d9e4139ef1beed8625',
    'targets/macrodetails/caucasian-male-young.target': '70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5',
    'targets/macrodetails/universal-male-young-maxmuscle-averageweight.target': 'c171ff9cc95e96273beb3e3b1969a01988c2d4982ebc6fe04bf81cf72ee3b295',
}
with TemporaryDirectory() as root:
    for path, digest in files.items():
        with urlopen(url + path, timeout=60) as response:
            data = response.read()
        if sha256(data).hexdigest() != digest:
            raise RuntimeError('Upstream asset changed: ' + path)
        (Path(root) / Path(path).name).write_bytes(data)
    subprocess.run([sys.executable, here/'make.py'], cwd=root, check=True)
    subprocess.run(['blender', '-b', '-t', '3', '--python-exit-code', '1', '-P', here/'bake.py'], cwd=root, check=True)
    subprocess.run([sys.executable, here/'pack.py'], cwd=root, check=True)
    (here.parents[1]/'public/athlete.json').write_bytes((Path(root)/'athlete.json').read_bytes())
    subprocess.run([sys.executable, here/'routines.py'], cwd=root, check=True)
    for clip in Path(root).glob('move*.json'):
        (here.parents[1]/'public'/clip.name).write_bytes(clip.read_bytes())
