from src import *
w=Path('财富管理期末复习')
z=w/'02_完整章节笔记';z.mkdir(exist_ok=True)
fs=sorted(Path('分章讲稿').glob('*.md'))
pdf=sorted(Path('课件').glob('0*'))
def read(f):return Path(f).read_text(encoding='utf-8-sig').strip()
def save(f,a):
 a=re.sub(r'【(\d+)】',lambda m:f'[[财富管理/课件/课本.pdf#page={int(m[1])+11}|教材第{m[1]}页]]',a)
 a=re.sub(r'【([ABCD])(\d+)】',lambda m:f'[[{pdf["ABCD".index(m[1])].name}#page={m[2]}|{pdf["ABCD".index(m[1])].stem[3:]} · PDF {m[2]}]]',a)
 f.write_text(a.strip()+'\n',encoding='utf8')
a=read('期末重点整理.md').split('        - 贷款本金余额')[0]
a=re.sub(r'\[\[课本.pdf#search=.*?\|课本, p.(\d+)\]\]',lambda m:'【'+str(int(m[1])-11)+'】',a)
a=re.sub(r'(?m)^    (?! )','',a).replace('增肌','增加').replace('出本金','除本金').replace('支付公式','致富公式').replace('还请','还清').replace('而是已经','二是已经').replace('生成厂家','生产厂家').replace('家庭资产的分类','家庭资产的分类（按持有目的划分）').replace('自用车、私家车','自住房、私家车').replace('财富管理成就率\n','财富管理成就率 = 净资产 ÷（年储蓄 × 已工作年数）\n').replace('3) 财富自由度','3) 财务自由度 = 年财富管理收入 ÷ 年支出').replace('家庭必须','家庭必须').replace('这个财富变成了企业的资产','这笔财富成为企业管理的资产，受托管理不等于企业自有').replace('写\n作','写作').replace('金融机构财富管理主题','金融机构财富管理主题').replace('==🟡贵金属、艺术收藏品==','为增值持有的贵金属、艺术收藏品')
a+=r'''        - 第 $k$ 期初余额 = 贷款本金 − $(k-1)$ × 每期本金。利息按期初余额计算。
**等额本息法**：设本金 $P$，每期利率 $i$，共 $n$ 期，每期末还款 $A$。
$$A=\frac{Pi(1+i)^n}{(1+i)^n-1}$$
前期余额大、利息多，随后利息减少、本金增加。两法比较要看**承受能力的时间分布、提前还款的可能、本息总和**。相同正利率、期限和本金下，按期还清时等额本金首期压力大、总利息少。提前结清应比较当时剩余本金、已付利息、违约成本及资金用途。
'''
tail=read('tail.md')
save(w/'01_老师重点录音整理.md','> 沿用原稿第 1—12 项，补齐第 12 项并续写。页码按教材印刷页，课件按 PDF 页。录音指现有文字稿，考试题型见文末。\n\n'+a+'\n'+tail)
