import gzip,json,struct,numpy as np
A='/tmp/claude-0/s/048170023076/scratchpad/hum/ara3d-data/assets/'
T={'f32':np.float32,'u32':np.uint32,'u16':np.uint16,'i16':np.int16,'u8':np.uint8,'Float32Array':np.float32,'Uint32Array':np.uint32,'Uint16Array':np.uint16,'Int16Array':np.int16,'Uint8Array':np.uint8}
def raw(f): return gzip.decompress(open(A+f,'rb').read())
