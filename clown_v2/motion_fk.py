"""Shared reader: a GLB's skeleton and clips, sampled at a fixed rate with forward kinematics (world position and local rotation per bone)."""
import json, struct
import numpy as np


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def slerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0:
        b, d = -b, -d
    if d > 0.9995:
        q = a + t * (b - a)
        return q / np.linalg.norm(q)
    th = np.arccos(d)
    return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)


class Glb:
    def __init__(self, path):
        b = open(path, 'rb').read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j = json.loads(b[20:20 + n])
        self.b, self.off = b, 20 + n + 8
        self.nodes = self.j['nodes']
        self.names = [nd.get('name', '') for nd in self.nodes]
        self.parent = [-1] * len(self.nodes)
        for i, nd in enumerate(self.nodes):
            for c in nd.get('children', []):
                self.parent[c] = i

    def acc(self, i):
        a = self.j['accessors'][i]
        bv = self.j['bufferViews'][a['bufferView']]
        w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(self.b, np.float32, a['count'] * w, self.off + bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w).astype(np.float64)

    def clip(self, name):
        for a in self.j['animations']:
            if a['name'] == name:
                tracks = {}
                for c in a['channels']:
                    s = a['samplers'][c['sampler']]
                    tracks[(c['target']['node'], c['target']['path'])] = (self.acc(s['input'])[:, 0], self.acc(s['output']))
                return tracks
        return None

    def local(self, tracks, node, t):
        nd = self.nodes[node]
        out = {'translation': np.array(nd.get('translation', [0, 0, 0]), float), 'rotation': np.array(nd.get('rotation', [0, 0, 0, 1]), float), 'scale': np.array(nd.get('scale', [1, 1, 1]), float)}
        for path in out:
            tr = tracks.get((node, path))
            if tr is None:
                continue
            ts, vs = tr
            if t <= ts[0]:
                out[path] = vs[0]
            elif t >= ts[-1]:
                out[path] = vs[-1]
            else:
                k = int(np.searchsorted(ts, t, side='right')) - 1
                u = (t - ts[k]) / (ts[k + 1] - ts[k])
                out[path] = slerp(vs[k], vs[k + 1], u) if path == 'rotation' else vs[k] + u * (vs[k + 1] - vs[k])
        return out

    def pose(self, tracks, t):
        """world 4x4 per node and local rotation per node at time t"""
        W, R = [None] * len(self.nodes), [None] * len(self.nodes)

        def world(i):
            if W[i] is not None:
                return W[i]
            L = self.local(tracks, i, t)
            R[i] = L['rotation']
            m = np.eye(4)
            m[:3, :3] = qmat(L['rotation']) * L['scale']
            m[:3, 3] = L['translation']
            W[i] = m if self.parent[i] < 0 else world(self.parent[i]) @ m
            return W[i]
        for i in range(len(self.nodes)):
            world(i)
        return W, R

    def length(self, tracks):
        return max(float(ts[-1]) for ts, _ in tracks.values())
