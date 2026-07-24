import struct, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for rel in ('docs/images/gmail-preview.png', 'docs/images/popup.png'):
    path = os.path.join(ROOT, rel)
    with open(path, 'rb') as f:
        f.read(16)
        w, h = struct.unpack('>II', f.read(8))
    print(f'{rel}: {w}x{h}')
