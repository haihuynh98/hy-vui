import sys
from vieneu import Vieneu
L={"7":"Chạm nhẹ một cái, là hai tà áo mở ra nè!","8":"Ảnh cưới lồng trong khung thêu hoa, hai bên có đôi chim phượng rực rỡ!","9":"Cô dâu mặc áo Nhật Bình, chú rể mặc áo tấc, xinh quá trời luôn!"}
w=int(sys.argv[1]); v=Vieneu(backend="onnx")
for t in range(w*2,w*2+2):
  for i,s in L.items(): v.save(v.infer(s,voice="Hải Đăng",temperature=[.8,.95][t%2]),f"takes/{i}_{t}.wav")
