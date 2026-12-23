"""Decode every frame, check motion by region, and save visual evidence."""
import hashlib
import statistics
from PIL import ImageChops, ImageStat
from edit import CUTS, CAPTURE, EXPORTS, DEMOS, FFMPEG, Image, LANCZOS, os, subprocess, json


def difference(a, b):
    return statistics.mean(ImageStat.Stat(ImageChops.difference(a, b)).mean)


def frames(path, size, count_expected):
    proc = subprocess.Popen([FFMPEG, '-v', 'error', '-xerror', '-i', str(path), '-threads', '2',
                             '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    count = 0
    while raw := proc.stdout.read(size[0]*size[1]*3):
        yield count, Image.frombytes('RGB', size, raw)
        count += 1
    assert proc.wait() == 0 and count == count_expected


def inspect_film(path, size, regions, duration=34):
    data = path.read_bytes()
    if path.suffix == '.mp4':
        assert 0 < data.index(b'moov') < data.index(b'mdat')
        cover = Image.open(path.with_name(path.stem+'-cover.png')).convert('RGB')
        assert cover.size == size
        if size[1] == 1920:
            jpeg = path.with_name(path.stem+'-cover.jpg')
            with Image.open(jpeg) as image:
                assert image.size == size and jpeg.stat().st_size < 8000000
                assert difference(image,cover) < 2
    else:
        info = json.loads(subprocess.check_output([
            os.environ.get('FFPROBE_PATH', 'ffprobe'), '-v', 'error', '-show_streams',
            '-show_format', '-of', 'json', str(path)]))
        v, = info['streams']
        assert (v['width'], v['height']) == size and v['pix_fmt'] == 'gbrp'
        assert v['avg_frame_rate'] == '30/1' and float(info['format']['duration']) == 34
        cover = Image.open(CAPTURE/'first.png').convert('RGB')
    previous = [None]*len(regions)
    changes = [0]*len(regions)
    tail = 0
    moving = 0
    rest = None
    for i, image in frames(path, size, duration*30):
        static = duration == 40 and 31*30 <= i < 37*30
        if static:
            # Compare the encoded static calendar without the editorial text.
            region = image.crop(regions[0]).resize((256,224), LANCZOS)
            if rest is None:
                rest = region
            assert difference(rest,region) < 1.5
        else:
            moving += 1
        if not i:
            error = difference(cover,image)
            assert error < 4
        for j, rect in enumerate(regions):
            current = image.crop(rect).tobytes()
            if not static and previous[j] is not None and previous[j] != current:
                changes[j] += 1
                if i >= duration*30-60:
                    tail += 1
            previous[j] = current
        if i in (0, 120, 180, 255, 285, 330, 405, 480, 585, 640, 680, 695, 710, 730, 840, 1019, 1199):
            image.resize((432, round(432*size[1]/size[0])), LANCZOS).save(CAPTURE/f'{path.stem}-{i}.png')
    print(path.name, 'first MAE', round(error,3), 'changes', changes, 'end',tail,flush=True)
    assert min(changes) > moving*0.85 and tail > 50


def inspect_loop(name):
    animation = Image.open(DEMOS/f'christmas-{name}.webp')
    poster = Image.open(DEMOS/f'christmas-{name}-poster.png').convert('RGB')
    assert animation.size == poster.size == ((960,1730) if name == 'eve' else (686,1236))
    diffs = []
    for i in range(animation.n_frames):
        animation.seek(i)
        current = animation.convert('RGB').resize((240,432), LANCZOS)
        if i:
            diffs.append(difference(current,previous))
        else:
            first = current
        if i in (0, 1, animation.n_frames-2, animation.n_frames-1, animation.n_frames-9):
            current.save(CAPTURE/f'{name}-loop-{i}.png')
        previous = current
    seam = difference(first,previous)
    print(name, 'seam/median/max',seam,statistics.median(diffs),max(diffs),flush=True)
    assert 0 < seam <= max(diffs)*1.25


if __name__ == '__main__':
    inspect_film(CAPTURE/'calendar.mkv',(1372,1236),
                 [(0,104,686,224),(0,960,686,1236),(686,104,1372,218),(686,944,1372,1236)])
    events = json.loads((CAPTURE/'fixture.json').read_text())['/api/calendar']['events']
    assert [e['title'] for e in events if e['start'][:10] in ('2026-12-24','2026-12-25')] == [
        'Christmas Eve', 'Bake Sugar Cookies', 'Candlelight Service',
        'Christmas Day', 'Open Presents', 'Christmas Dinner']
    for cut, (_, seconds, _) in CUTS.items():
        for fmt, height, top in [('linkedin',1350,344), ('vertical',1920,677)]:
            name = fmt if cut == 'combined' else cut+'-'+fmt
            inspect_film(EXPORTS/f'daymark-christmas-{name}.mp4',(1080,height),
                         [(100,top,900,top+730)], seconds)
    for name in ['eve','day']:
        inspect_loop(name)
    for path in sorted([*EXPORTS.glob('daymark-christmas-*'), *DEMOS.glob('christmas-*')]):
        print(path.name, path.stat().st_size, hashlib.sha256(path.read_bytes()).hexdigest())
