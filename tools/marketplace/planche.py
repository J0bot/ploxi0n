import sys,json,os
from PIL import Image,ImageDraw,ImageFont
d,sortie,cols,larg=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); ids=sys.argv[5].split(',') if sys.argv[5]!='-' else [x for x in sys.stdin.read().split() if x]
f=ImageFont.load_default(size=13); h=int(larg*844/390); lig=(len(ids)+cols-1)//cols; o=Image.new('RGB',(cols*(larg+8),lig*(h+22)),(70,70,70)); g=ImageDraw.Draw(o)
for i,x in enumerate(ids):
    X,Y=(i%cols)*(larg+8),(i//cols)*(h+22); g.text((X+2,Y+3),x[:int(larg/7.2)],fill=(255,235,120),font=f); p=f'{d}/{x}.jpg'
    if os.path.exists(p):
        try: o.paste(Image.open(p).convert('RGB').resize((larg,h),Image.LANCZOS),(X,Y+20))
        except Exception as e: g.text((X+5,Y+50),str(e)[:20],fill=(255,0,0),font=f)
o.save(sortie,quality=80)
