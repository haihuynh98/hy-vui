import sys,time
from vieneu import Vieneu
L=["Ơ kìa! Thiệp cưới mà cũng mặc áo Nhật Bình luôn hả trời?!",
"Chạm một cái, hai vạt áo mở ra nè!",
"Ảnh cưới nằm gọn trong nẹp cổ thêu hoa, hai bên là đôi phượng rực rỡ!",
"Cô dâu áo Nhật Bình, chú rể áo tấc, xinh quá trời luôn!",
"Lịch cưới, album, hộp mừng cưới, có đủ hết!",
"Thích đỏ son, tím Huế, hay xanh ngọc? Chọn liền tay!",
"Vào hỷ vui chấm com, tạo thiệp miễn phí nha!"]
w=int(sys.argv[1])
v=Vieneu(backend="onnx")
for t in range(w*3,w*3+3):
  for i,s in enumerate(L):
    a=v.infer(s,voice="Hải Đăng",temperature=[0.8,0.95,1.05][t%3])
    v.save(a,f"takes/{i}_{t}.wav"); print(i,t,len(a)/48000,time.time(),flush=True)
