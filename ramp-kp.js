// Staging pilot: this is a board observation, not a calibrated mainline KP.
(() => {
  'use strict';
  const road='sanyo',facility='広島東IC',minZoom=16;
  const existingBoards=[
    {label:'A 300',way:27480388,connection:'E2上り入口',
      point:[34.45090210977018,132.5445726250845],observed:'2026年5月',views:2,intersectionAngle:79.69},
    {label:'A2 560',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509522307,132.5444379773],observed:'2026年5月',views:3,intersectionAngle:78.43},
    {label:'A2 580',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509426621,132.5446585063],observed:'2026年5月',views:3,intersectionAngle:89.44,
      evidenceNote:'同表記の板が2枚見える写真では、別の2写真と照合できた壁継ぎ目側の板だけを登録。'},
    {label:'A2 600',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4509209269,132.5448767546],observed:'2026年5月',views:3,intersectionAngle:80.84},
    {label:'A2 620',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4508882295,132.5450922369],observed:'2026年5月',views:2,intersectionAngle:65.22},
    {label:'A2 640',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4508456696,132.5453037246],observed:'2026年5月',views:2,intersectionAngle:31.43},
    {label:'A2 660',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4507870501,132.5455179448],observed:'2026年5月',views:3,intersectionAngle:84.05},
    {label:'A2 680',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4507190159,132.5457222917],observed:'2026年5月',views:3,intersectionAngle:77.38},
    {label:'A2 700',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4506400037,132.5459209128],observed:'2026年5月',views:3,intersectionAngle:73.16},
    {label:'A2 720',way:27944980,destination:'福山・岡山・広島空港方面',
      point:[34.4505498224,132.5461132066],observed:'2026年5月',views:3,intersectionAngle:71.03,
      evidenceNote:'橋端の壁の板。隣接way 27944981にも撮影視点があるが、板は27944980側。'},
    {label:'A2 740',way:27944981,destination:'福山・岡山・広島空港方面',
      point:[34.450470079,132.5462894429],observed:'2026年5月',views:3,intersectionAngle:83.96,
      evidenceNote:'A2の継続区間。板の前面2視点と裏の取付金具1視点を照合。'},
    {label:'B1 520',way:149100478,destination:'広島東',
      point:[34.4519614879,132.5421761856],observed:'2025年5月',views:2,intersectionAngle:48.95,
      evidenceNote:'正面2視点で合流付近の白い板と壁の汚れを照合。板は共用区間149100478側の壁。'},
    {label:'B2 380',way:149100478,destination:'広島東',
      point:[34.45157038606686,132.5447116814169],observed:'2025年5月',views:2,intersectionAngle:43.71},
    {label:'B2 480',way:149100478,destination:'広島東',
      point:[34.45177475970786,132.54365131806495],observed:'2025年5月',views:2,intersectionAngle:40.20},
    {label:'B2 500',way:149100478,destination:'広島東',
      point:[34.45176487244098,132.5434342987233],observed:'2025年5月',views:3,intersectionAngle:67.20,
      evidenceNote:'交会角には裏側からの同一支柱の照合も含む。独立した位置推定。'},
    {label:'B2 520',way:149100478,destination:'広島東',
      point:[34.45176850938194,132.54321960117088],observed:'2025年5月',views:3,intersectionAngle:49.09},
    {label:'B2 540',way:149100478,destination:'広島東',
      point:[34.4517837603,132.5430035155],observed:'2025年5月',views:2,intersectionAngle:58.09},
    {label:'B2 560',way:149100478,destination:'広島東',
      point:[34.451808047,132.5428116943],observed:'2025年5月',views:2,intersectionAngle:60.54,
      evidenceNote:'板面1視点と、裏の取付金具で同じ支柱を確認した1視点を照合。'},
    {label:'B2 580',way:149100478,destination:'広島東',
      point:[34.4518492583,132.5426015139],observed:'2025年5月',views:3,intersectionAngle:88.81,
      evidenceNote:'板面2視点と、裏面から同じ支柱を確認した1視点を照合。'},
    {label:'B2 600',way:149100478,destination:'広島東',
      point:[34.4518992772,132.542389254],observed:'2025年5月',views:2,intersectionAngle:83.62,
      evidenceNote:'板の前面1視点と裏の取付金具1視点を照合。'}
  ];
  // Only the supplied estimate is used for added board positions.
  const addedBoards=[
    {label:'A1 620',way:27944981,destination:'E2 福山・岡山・広島空港方面',point:[34.4503563887009,132.5466042754321],views:2,intersectionAngle:52.01898956298831},
    {label:'A1 640',way:27944981,destination:'E2 福山・岡山・広島空港方面',point:[34.45030500025101,132.54681213847795],views:2,intersectionAngle:47.066879272460895},
    {label:'A1 660',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.4502608426781,132.5470216905391],views:2,intersectionAngle:47.3594818115235},
    {label:'A1 680',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.45019918101461,132.54727488397708],views:2,intersectionAngle:23.327278137207106},
    {label:'A1 700',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.4501651716716,132.54746639637344],views:2,intersectionAngle:30.75344848632811},
    {label:'A1 720',way:24984232,destination:'E2 福山・岡山・広島空港方面',point:[34.450138956682835,132.54766897487292],views:2,intersectionAngle:48.705360412597706},
    {label:'B1 540',way:27944971,destination:'広島東方面',point:[34.45203685754024,132.5419837566006],views:3,intersectionAngle:72.11068065746409},
    {label:'B1 580',way:105261978,destination:'広島東方面',point:[34.452227509058496,132.54161008392748],views:3,intersectionAngle:59.14569091796877},
    {label:'B1 600',way:105261978,destination:'広島東方面',point:[34.45232996576847,132.5414403032799],views:3,intersectionAngle:62.79731750488279},
    {label:'B1 620',way:105261978,destination:'広島東方面',point:[34.452442210705186,132.54126055430487],views:3,intersectionAngle:85.98749542236331},
    {label:'C1 400',way:114673575,destination:'E2 岩国・北九州方面',point:[34.45158570274358,132.54152500577612],views:5,intersectionAngle:89.24398803710932},
    {label:'C1 420',way:114673575,destination:'E2 岩国・北九州方面',point:[34.451707976488954,132.5413639110264],views:3,intersectionAngle:86.72418212890621},
    {label:'C1 460',way:114673575,destination:'E2 岩国・北九州方面',point:[34.451943469140176,132.54103184743772],views:3,intersectionAngle:40.77664184570316},
    {label:'C1 480',way:1472223413,destination:'E2 岩国・北九州方面',point:[34.452072906954776,132.54087537211268],views:2,intersectionAngle:65.81625366210935},
    {label:'B1 560',way:105261978,destination:'広島東方面',point:[34.45212732709326,132.54179170340436],views:3,intersectionAngle:71.46213531494142},
    {label:'2号 460',way:149100482,destination:'広島高速1号方面',point:[34.451673098736684,132.54271727193705],views:2,intersectionAngle:45.10101318359372},
    {label:'2号 440',way:149100482,destination:'広島高速1号方面',point:[34.451612803962554,132.5429278483664],views:2,intersectionAngle:32.1919860839844},
    {label:'2号 420',way:149100482,destination:'広島高速1号方面',point:[34.451567723627285,132.54313809914655],views:2,intersectionAngle:23.941055297851584},
    {label:'2号 400',way:149100482,destination:'広島高速1号方面',point:[34.45151675758045,132.54334252173015],views:2,intersectionAngle:50.62844848632819},
    {label:'2号 380',way:149100482,destination:'広島高速1号方面',point:[34.451430950619866,132.54353119544854],views:2,intersectionAngle:38.28196716308591},
    {label:'3号 240',way:114673516,destination:'E2 岩国・北九州方面',point:[34.45071354162741,132.54276719626566],views:2,intersectionAngle:60.630477905273466},
    {label:'4号 140',way:28664559,destination:'広島高速1号方面',point:[34.44969798744414,132.54268399498545],views:2,intersectionAngle:76.6768798828125},
    {label:'C2 160',way:114673772,destination:'E2 岩国・北九州方面',point:[34.45068454192423,132.54308990748527],views:2,intersectionAngle:70.3924255371094},
    {label:'C2 180',way:114673772,destination:'E2 岩国・北九州方面',point:[34.450809406437024,132.54300586363834],views:3,intersectionAngle:79.34063720703116},
    {label:'C1 440',way:114673575,destination:'E2 岩国・北九州方面',point:[34.45182732651346,132.54119776279197],views:4,intersectionAngle:68.35208129882812},
    {label:'C1 500',way:1472223413,destination:'E2 岩国・北九州方面',point:[34.45220367361514,132.54071995757485],views:3,intersectionAngle:49.47824096679687},
    {label:'1号 240',way:24238057,destination:'E2 岡山・広島空港方面',point:[34.45061425602201,132.54305876112474],views:2,intersectionAngle:59.884494781494155},
    {label:'B2 400',way:149100478,destination:'広島東方面',point:[34.45170579327641,132.5445405477092],views:2,intersectionAngle:29.56065368652338},
    {label:'B2 420',way:149100478,destination:'広島東方面',point:[34.45178794639141,132.54431919378112],views:3,intersectionAngle:80.24492645263672},
    {label:'B2 440',way:149100478,destination:'広島東方面',point:[34.45181267782429,132.5440867675513],views:3,intersectionAngle:47.593605041503906},
    {label:'B2 460',way:149100478,destination:'広島東方面',point:[34.45179588384382,132.54384729099723],views:3,intersectionAngle:85.01243591308594,prefixEstimated:true}
  ];
  const seriesOf=board=>board.label.slice(0,board.label.lastIndexOf(' '));
  const boardNumber=board=>Number(board.label.slice(board.label.lastIndexOf(' ')+1));
  const nextBoards=[
    {label:'3号 40',way:114673845,point:[34.449287595884115,132.5415335385808],views:2},
    {label:'3号 80',way:114673845,point:[34.44957825685505,132.54179787215185],views:2},
    {label:'3号 140',way:114673516,point:[34.449984324419155,132.54224190500554],views:3},
    {label:'4号 100',way:28664559,point:[34.44949951981323,132.54232588827261],views:2},
    {label:'4号 120',way:28664559,point:[34.44960490968295,132.5425010089215],views:2},
    {label:'1号 160',way:24238057,point:[34.45008083643128,132.5424757161288],views:2},
    {label:'2号 260',way:105261979,point:[34.450442029077614,132.5435804887059],views:2},
    {label:'3号 60',way:114673845,point:[34.449438402140814,132.54166107904115],views:2},
    {label:'3号 100',way:114673516,point:[34.449714430010374,132.54194967020211],views:3},
    {label:'3号 120',way:114673516,point:[34.44985016212702,132.54209609406368],views:3},
    {label:'3号 160',way:114673516,point:[34.45012115924008,132.54239038039603],views:2},
    {label:'3号 180',way:114673516,point:[34.45025693817228,132.5425369489191],views:2},
    {label:'3号 200',way:114673516,point:[34.45039674805845,132.54266177784777],views:3},
    {label:'3号 220',way:114673516,point:[34.45054940296697,132.5427450275055],views:2},
    {label:'1号 140',way:24238057,point:[34.44994427794669,132.54232964058153],views:2},
    {label:'1号 200',way:24238057,point:[34.45034459537036,132.54276435604388],views:3},
    {label:'1号 220',way:24238057,point:[34.450481181411845,132.5429134341555],views:3},
    {label:'2号 100',way:105261979,point:[34.44958205148001,132.54219192888974],views:2},
    {label:'2号 120',way:105261979,point:[34.449710673960524,132.54234323969763],views:3},
    {label:'2号 140',way:105261979,point:[34.44983250982655,132.54250057694276],views:3},
    {label:'2号 160',way:105261979,point:[34.4499499576611,132.54267087435164],views:2},
    {label:'2号 200',way:105261979,point:[34.45015603571344,132.5430171780695],views:2},
    {label:'2号 220',way:105261979,point:[34.45024977766466,132.5432031863754],views:3},
    {label:'2号 240',way:105261979,point:[34.45033740602099,132.5433927467802],views:3},
    {label:'2号 280',way:105261979,point:[34.45058012285568,132.54372912817016],views:2},
    {label:'2号 340',way:105261979,point:[34.451131156837924,132.5438104138248],views:2},
    {label:'2号 360',way:105261979,point:[34.451293703079564,132.54369985751055],views:2},
    {label:'4号 280',way:28664559,point:[34.4501858258499,132.54407785107378],views:2},
    {label:'3号 260',way:114673516,point:[34.45087488581034,132.54272440244634],views:2},
    {label:'3号 280',way:114673516,point:[34.45101923792167,132.54261636691422],views:2},
    {label:'4号 220',way:28664559,point:[34.44999649026583,132.54347694783635],views:2},
    {label:'4号 240',way:28664559,point:[34.450062446893554,132.5436749243394],views:3},
    {label:'4号 300',way:28664559,point:[34.45023189601383,132.54428312149335],views:2},
    {label:'1号 340',way:24238057,point:[34.4512142262292,132.54386297269662],views:2},
    {label:'1号 380',way:24238057,point:[34.45125479396476,132.54432312690668],views:3},
    {label:'1号 400',way:24238057,point:[34.45120476793708,132.5445383371548],views:2},
    {label:'1号 120',way:24238057,point:[34.44980965029939,132.54218201471687],views:2},
    {label:'1号 80',way:149100485,point:[34.44954058954871,132.5418844260644],views:2},
    {label:'3号 20',way:114673845,point:[34.44912363210031,132.54140572464036],views:2},
    {label:'1号 100',way:24238057,point:[34.44967229530392,132.54203328652386],views:3},
    {label:'1号 260',way:24238057,point:[34.45074923703053,132.5432064530146],views:2,labelStatus:"number_inferred"},
    {label:'1号 360',way:24238057,point:[34.45125845393897,132.54409375846984],views:3},
    {label:'4号 160',way:28664559,point:[34.44977876735749,132.5428750606454],views:2},
    {label:'4号 260',way:28664559,point:[34.45012802619904,132.54387731457254],views:3,labelStatus:"number_inferred"},
    {label:'1号 480',way:24238057,point:[34.45074728891754,132.5452292304878],views:2},
    {label:'1号 520',way:1472223414,point:[34.45054738457187,132.54558955968733],views:2},
    {label:'1号 540',way:1472223414,point:[34.45048301347831,132.54579404215977],views:2},
    {label:'1号 580',way:1472223414,point:[34.45038529580063,132.54620943068596],views:2},
    {label:'1号 600',way:1472223414,point:[34.450349862497575,132.54637876998922],views:2},
    {label:'1号 500',way:24238057,point:[34.45064905410651,132.54538601321704],views:2,labelStatus:"number_inferred"},
    {label:'A2 320',way:27480388,point:[34.45099753163753,132.54463359734316],views:3},
    {label:'A2 340',way:27480388,point:[34.45112715071302,132.5447150482236],views:0,labelStatus:'interpolated',fromLabel:'A2 320',toLabel:'A2 400',distanceWarning:true},
    {label:'A2 360',way:27480388,point:[34.451275057629864,132.54471074207893],views:0,labelStatus:'interpolated',fromLabel:'A2 320',toLabel:'A2 400',distanceWarning:true},
    {label:'A2 380',way:27480388,point:[34.451416638638335,132.54465832897836],views:0,labelStatus:'interpolated',fromLabel:'A2 320',toLabel:'A2 400',distanceWarning:true},
    {label:'A2 400',way:27480388,point:[34.4515162982402,132.54452980044675],views:2},
    {label:'A2 420',way:27480388,point:[34.45165275055411,132.54433821889356],views:0,labelStatus:'interpolated',fromLabel:'A2 400',toLabel:'A2 460',distanceWarning:true},
    {label:'A2 440',way:27480388,point:[34.4516392465761,132.5440791201322],views:0,labelStatus:'interpolated',fromLabel:'A2 400',toLabel:'A2 460',distanceWarning:true},
    {label:'A2 460',way:27480388,point:[34.451472237134645,132.5439460675708],views:3},
    {label:'A2 480',way:27480388,point:[34.451302831260584,132.54388859628617],views:3},
    {label:'A2 500',way:27480388,point:[34.45115103966848,132.543942501892],views:3},
    {label:'A2 520',way:27480388,point:[34.45104874291934,132.54406291320885],views:3},
    {label:'A2 540',way:27480388,point:[34.450938974903394,132.54422203828665],views:0,labelStatus:'interpolated',fromLabel:'A2 520',toLabel:'A2 560'},
    {label:'1号 180',way:24238057,point:[34.45018988631864,132.54265054393545],views:0,labelStatus:"interpolated",fromLabel:"1号 160",toLabel:"1号 200"},
    {label:'1号 280',way:24238057,point:[34.45085504953362,132.5433777609127],views:0,labelStatus:"interpolated",fromLabel:"1号 240",toLabel:"1号 340"},
    {label:'1号 300',way:24238057,point:[34.45098316812036,132.54352662882894],views:0,labelStatus:"interpolated",fromLabel:"1号 240",toLabel:"1号 340"},
    {label:'1号 320',way:24238057,point:[34.45109810678958,132.54369018602281],views:0,labelStatus:"interpolated",fromLabel:"1号 240",toLabel:"1号 340"},
    {label:'1号 420',way:24238057,point:[34.45107967267323,132.5447101949693],views:0,labelStatus:"interpolated",fromLabel:"1号 400",toLabel:"1号 480"},
    {label:'1号 440',way:24238057,point:[34.450964784600295,132.54487998929787],views:0,labelStatus:"interpolated",fromLabel:"1号 400",toLabel:"1号 480"},
    {label:'1号 460',way:24238057,point:[34.450838980113105,132.54503833483034],views:0,labelStatus:"interpolated",fromLabel:"1号 400",toLabel:"1号 480"},
    {label:'1号 560',way:1472223414,point:[34.45039425017587,132.54598810066284],views:0,labelStatus:"interpolated",fromLabel:"1号 540",toLabel:"1号 580"},
    {label:'2号 180',way:105261979,point:[34.45007743883365,132.5428237949271],views:0,labelStatus:"interpolated",fromLabel:"2号 160",toLabel:"2号 200"},
    {label:'2号 300',way:105261979,point:[34.45076230178507,132.54378343353133],views:0,labelStatus:"interpolated",fromLabel:"2号 280",toLabel:"2号 340"},
    {label:'2号 320',way:105261979,point:[34.4509414594753,132.5438025299074],views:0,labelStatus:"interpolated",fromLabel:"2号 280",toLabel:"2号 340"},
    {label:'4号 180',way:28664559,point:[34.44988305186147,132.54305761655013],views:0,labelStatus:"interpolated",fromLabel:"4号 160",toLabel:"4号 220"},
    {label:'4号 200',way:28664559,point:[34.449957616535954,132.5432583675968],views:0,labelStatus:"interpolated",fromLabel:"4号 160",toLabel:"4号 220"}
  ];
  const existingDirections=new Map(addedBoards.filter(board=>/^[1-4]号$/.test(seriesOf(board)))
    .map(board=>[seriesOf(board),board.destination]));
  const completionBoards=[
    {"label":"D1 540","way":454645944,"point":[34.4498593798,132.5468180801],"views":2,"intersectionAngle":45.49,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 520","way":454645944,"point":[34.4498857567,132.5466018923],"views":2,"intersectionAngle":51.3,"labelStatus":"number_inferred","destination":"広島東方面"},
    {"label":"D1 500","way":454645944,"point":[34.4499166415,132.5463882798],"views":2,"intersectionAngle":50.9,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 480","way":454645944,"point":[34.4499505066,132.5461757149],"views":2,"intersectionAngle":43.37,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 460","way":454645944,"point":[34.4499882913,132.5459600237],"views":2,"intersectionAngle":62.97,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 440","way":37093187,"point":[34.450021365,132.5457484827],"views":2,"intersectionAngle":54.36,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 420","way":37093187,"point":[34.4500475926,132.5455312441],"views":2,"intersectionAngle":71.65,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D1 400","way":37093187,"point":[34.450065786,132.5453127477],"views":2,"intersectionAngle":83.4,"hasReadStatus":true,"destination":"広島東方面","evidenceNote":"D2 320との境界は未確定。"},
    {"label":"D2 320","way":37093187,"point":[34.4500805523,132.5450138185],"views":2,"intersectionAngle":44.53,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 300","way":37093187,"point":[34.4500803178,132.5447665022],"views":2,"intersectionAngle":23.38,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 280","way":37093187,"point":[34.4500746055,132.5445326266],"views":2,"intersectionAngle":70.96,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 260","way":37093187,"point":[34.450061789,132.5443372058],"views":3,"intersectionAngle":89.71,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 240","way":37093187,"point":[34.4500438842,132.5441555687],"views":2,"intersectionAngle":28.86,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 220","way":37093187,"point":[34.4500156823,132.5439399658],"views":2,"intersectionAngle":86.3,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 200","way":37093187,"point":[34.4499825551,132.5437296348],"views":3,"intersectionAngle":67.9,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 180","way":37093187,"point":[34.4499479251,132.5435168673],"views":3,"intersectionAngle":88.05,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D2 160","way":37093187,"point":[34.4499223001,132.543302561],"views":3,"intersectionAngle":56.61,"labelStatus":"number_inferred","destination":"広島東方面"},
    {"label":"D2 140","way":37093187,"point":[34.449922727,132.5431469797],"views":4,"intersectionAngle":85.18,"hasReadStatus":true,"destination":"広島東方面","evidenceNote":"隣の160まで約14m。均等間隔に補正していません。"},
    {"label":"D2 120","way":37093187,"point":[34.449943989,132.5429340151],"views":4,"intersectionAngle":81.28,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"D 100","way":37093187,"point":[34.4499881693,132.5426975341],"views":2,"intersectionAngle":24.14,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"B 80","way":37093187,"point":[34.4500320489,132.5424873561],"views":2,"intersectionAngle":63.87,"hasReadStatus":true,"destination":"広島東方面","evidenceNote":"合流部の板。道路線への所属は未確定。"},
    {"label":"B 340","way":149100478,"point":[34.4512251793,132.5448599516],"views":4,"intersectionAngle":79.48,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"B 320","way":149100478,"point":[34.451038009,132.5448322542],"views":2,"intersectionAngle":83.96,"prefixEstimated":true,"destination":"広島東方面"},
    {"label":"B 300","way":149100478,"point":[34.4508570233,132.5447382151],"views":3,"intersectionAngle":41.67,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"B 220","way":149100478,"point":[34.4503162512,132.5441034802],"views":3,"intersectionAngle":68.05,"prefixEstimated":true,"destination":"広島東方面"},
    {"label":"B 180","way":149100478,"point":[34.4501425183,132.5437019781],"views":4,"intersectionAngle":88.57,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"B 160","way":149100478,"point":[34.4500822906,132.5434979019],"views":3,"intersectionAngle":64.45,"hasReadStatus":true,"destination":"広島東方面"},
    {"label":"B 60","way":114673516,"point":[34.4500779842,132.5423214778],"views":3,"intersectionAngle":69.39,"hasReadStatus":true,"destination":"広島東方面","evidenceNote":"合流部の板。比較道路は近接する別車路で所属は未確定。"},
    {"label":"C2 200","way":114673772,"point":[34.4509094432,132.5428297465],"views":3,"intersectionAngle":89.01,"hasReadStatus":true,"destination":"E2 岩国・北九州方面","evidenceNote":"同一支柱の別写真で先頭と末尾を照合。"},
    {"label":"C2 220","way":114673772,"point":[34.4509666522,132.5426213535],"views":2,"intersectionAngle":27.08,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C2 240","way":114673772,"point":[34.4510135288,132.5424357616],"views":2,"intersectionAngle":64.38,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C2 260","way":114673772,"point":[34.4510864072,132.5422373617],"views":3,"intersectionAngle":83.35,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C2 280","way":114673772,"point":[34.4511779733,132.5420522245],"views":3,"intersectionAngle":83.42,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C2 300","way":114673772,"point":[34.4513008281,132.5418644093],"views":3,"intersectionAngle":85.76,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C2 320","way":114673772,"point":[34.4514296722,132.5417120876],"views":3,"intersectionAngle":85.88,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"3号 300","way":149100454,"point":[34.4511329738,132.5424680258],"views":2,"intersectionAngle":86.67,"hasReadStatus":true},
    {"label":"3号 320","way":149100454,"point":[34.4512327198,132.5422843144],"views":4,"intersectionAngle":76.42,"hasReadStatus":true},
    {"label":"3号 340","way":149100454,"point":[34.4513268225,132.5420992828],"views":4,"intersectionAngle":71.46,"hasReadStatus":true},
    {"label":"3号 360","way":149100454,"point":[34.4514055864,132.5419553334],"views":5,"intersectionAngle":82.44,"hasReadStatus":true,"evidenceNote":"340から約16m、380まで約24m。"},
    {"label":"3号 380","way":149100454,"point":[34.4515285437,132.5417415885],"views":3,"intersectionAngle":82.84,"hasReadStatus":true},
    {"label":"A 240","way":27480388,"point":[34.4505285546,132.5441628073],"views":4,"intersectionAngle":63.32,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 260","way":27480388,"point":[34.4506352595,132.5443081376],"views":3,"intersectionAngle":24.18,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"1号 00","way":149100485,"point":[34.4489565915,132.5413966385],"views":2,"intersectionAngle":32.72,"hasReadStatus":true,"evidenceNote":"同じ画像の二重像を1件として照合。採用像により約0.9mの差。"},
    {"label":"2号 00","way":105261961,"point":[34.4488543485,132.541571724],"views":4,"intersectionAngle":86.69,"hasReadStatus":true},
    {"label":"4号 20","way":28664557,"point":[34.4489669398,132.5417617981],"views":3,"intersectionAngle":76.42,"hasReadStatus":true},
    {"label":"4号 40","way":28664557,"point":[34.4491153032,132.5418808841],"views":2,"intersectionAngle":70.1,"hasReadStatus":true},
    {"label":"4号 60","way":28664557,"point":[34.4492553256,132.5420186191],"views":2,"intersectionAngle":83.86,"hasReadStatus":true},
    {"label":"4号 80","way":28664557,"point":[34.4493851831,132.5421689406],"views":2,"intersectionAngle":72.34,"hasReadStatus":true},
    {"label":"1号 20","way":149100485,"point":[34.4490988115,132.541496531],"views":3,"intersectionAngle":74.31,"hasReadStatus":true},
    {"label":"1号 40","way":149100485,"point":[34.4492509241,132.5416149621],"views":3,"intersectionAngle":75.34,"hasReadStatus":true},
    {"label":"1号 60","way":149100485,"point":[34.4493929007,132.5417372463],"views":3,"intersectionAngle":66.92,"hasReadStatus":true},
    {"label":"2号 80","way":105261961,"point":[34.4494464877,132.5420526381],"views":3,"intersectionAngle":69.94,"hasReadStatus":true},
    {"label":"2号 60","way":105261961,"point":[34.449303576,132.5419249953],"views":3,"intersectionAngle":68.02,"hasReadStatus":true},
    {"label":"2号 40","way":105261961,"point":[34.4491591284,132.5417987184],"views":3,"intersectionAngle":72.25,"hasReadStatus":true},
    {"label":"2号 20","way":105261961,"point":[34.4490100729,132.5416824588],"views":3,"intersectionAngle":78.3,"hasReadStatus":true},
    {"label":"2号 480","way":149100482,"point":[34.4517454847,132.5425234987],"views":3,"intersectionAngle":86.21,"hasReadStatus":true},
    {"label":"4号 320","way":1472223410,"point":[34.4502561447,132.5444965569],"views":2,"intersectionAngle":68.28,"labelStatus":"number_inferred","evidenceNote":"草で隠れた数字を前後の番号から推定。"},
    {"label":"4号 360","way":1472223410,"point":[34.4502237134,132.5449223956],"views":3,"intersectionAngle":77.79,"hasReadStatus":true},
    {"label":"C 120","way":114673772,"point":[34.4503888683,132.5430035506],"views":3,"intersectionAngle":34.06,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C 100","way":114673772,"point":[34.4503066234,132.542850135],"views":3,"intersectionAngle":29.01,"labelStatus":"number_inferred","destination":"E2 岩国・北九州方面","evidenceNote":"白飛びにより番号の一部を推定。"},
    {"label":"3号 00","way":114673845,"point":[34.4489965866,132.5413226265],"views":4,"intersectionAngle":59.43,"hasReadStatus":true,"evidenceNote":"近くの別表記の板とは別支柱。"},
    {"label":"4号 00","way":28664557,"point":[34.4488003104,132.5416812399],"views":3,"intersectionAngle":89.97,"hasReadStatus":true,"evidenceNote":"壁側の板。道路中心線から約7.8m。"},
    {"label":"4号 380","way":1472223410,"point":[34.4501814328,132.545131337],"views":3,"intersectionAngle":88.56,"hasReadStatus":true},
    {"label":"A 100","way":27480388,"point":[34.4501946469,132.5428189245],"views":2,"intersectionAngle":75.39,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面","evidenceNote":"分岐先の板面と草に隠れた支柱を照合。位置は要再確認。"},
    {"label":"A 120","way":27480388,"point":[34.4501702706,132.5430317438],"views":3,"intersectionAngle":75.52,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 140","way":27480388,"point":[34.4501751028,132.543206729],"views":3,"intersectionAngle":86.69,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 160","way":27480388,"point":[34.4502188497,132.543459898],"views":3,"intersectionAngle":74.65,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 180","way":27480388,"point":[34.4502666712,132.543625831],"views":3,"intersectionAngle":83.61,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 200","way":27480388,"point":[34.450342141,132.5438221816],"views":4,"intersectionAngle":75.25,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"A 220","way":27480388,"point":[34.450434354,132.544007455],"views":3,"intersectionAngle":85.46,"hasReadStatus":true,"destination":"福山・岡山・広島空港方面"},
    {"label":"C1 540","way":149100456,"point":[34.4524413717,132.5403884652],"views":3,"intersectionAngle":79.03,"hasReadStatus":true,"destination":"E2 岩国・北九州方面"},
    {"label":"C1 560","way":149100456,"point":[34.4525625518,132.5402295767],"views":3,"intersectionAngle":88.64,"hasReadStatus":true,"destination":"E2 岩国・北九州方面","evidenceNote":"近景で二重に写るため別の板面と背面金具で照合。"},
    {"label":"A 280","way":27480388,"point":[34.450742057,132.544481053],"views":0,"labelStatus":"interpolated","fromLabel":"A 260","toLabel":"A 300","destination":"福山・岡山・広島空港方面"},
    {"label":"B 200","way":149100478,"point":[34.450251577,132.5438882461],"views":0,"labelStatus":"interpolated","fromLabel":"B 180","toLabel":"B 300","destination":"広島東方面"},
    {"label":"B 240","way":149100478,"point":[34.4504591135,132.5442579359],"views":0,"labelStatus":"interpolated","fromLabel":"B 180","toLabel":"B 300","destination":"広島東方面"},
    {"label":"B 260","way":149100478,"point":[34.4505851917,132.5444218141],"views":0,"labelStatus":"interpolated","fromLabel":"B 180","toLabel":"B 300","destination":"広島東方面"},
    {"label":"B 280","way":149100478,"point":[34.4507206834,132.5445743831],"views":0,"labelStatus":"interpolated","fromLabel":"B 180","toLabel":"B 300","destination":"広島東方面","boardSeen":true,"evidenceNote":"B 280の板面は判読。交会角が約7度のため道路上の参考点を表示。"},
    {"label":"4号 340","way":1472223410,"point":[34.4502840464,132.5447140563],"views":0,"labelStatus":"interpolated","fromLabel":"4号 320","toLabel":"4号 360"},
    {"label":"C1 520","way":149100456,"point":[34.4523489775,132.5405840138],"views":0,"labelStatus":"interpolated","fromLabel":"C1 500","toLabel":"C1 540","destination":"E2 岩国・北九州方面"}
  ];
  const boards=[...existingBoards,...addedBoards,...nextBoards.map(board=>({
    ...board,hasReadStatus:!board.labelStatus,destination:seriesOf(board)==='A2'?'福山・岡山・広島空港方面':existingDirections.get(seriesOf(board))
  })),...completionBoards.map(board=>({...board,destination:board.destination||existingDirections.get(seriesOf(board))}))];
  const seriesTitles={A:'A｜E2上り入口',A2:'A2｜福山・岡山・広島空港方面',B1:'B1｜広島東方面',B2:'B2｜広島東方面'};
  const ramps=boards.reduce((groups,board)=>{
      const series=seriesOf(board);
      if(!groups.has(series))groups.set(series,[]);
      groups.get(series).push(board);
      return groups;
    },new Map());
  const seriesOrder=['A','A1','A2','B','B1','B2','C','C1','C2','D','D1','D2','1号','2号','3号','4号'];
  const orderedSeries=[...new Set([...seriesOrder,...ramps.keys()])].filter(series=>ramps.has(series));
  const statusText={number_inferred:'番号推定',interpolated:'道路上補間'};
  const readLabel=board=>{
    const status=board.prefixEstimated?'接頭辞推定':statusText[board.labelStatus];
    return board.label+(status?'（'+status+'）':'');
  };
  const basis=board=>board.fromLabel+'〜'+board.toLabel;
  const element=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  function content(board){
    const root=element('div',null,'kp-facility-detail kp-ramp-kp-detail');
    root.append(element('strong',board.label),element('div',facility+' · ランプKP'));
    if(board.prefixEstimated)root.append(element('div','数字と板位置は確認済み。接頭辞は推定。'));
    if(board.connection)root.append(element('div','接続：'+board.connection));
    if(board.destination)root.append(element('div','行先：'+board.destination));
    const interpolated=board.labelStatus==='interpolated';
    const numberInferred=board.labelStatus==='number_inferred';
    if(interpolated){
      root.append(element('div','道路上補間（参考点）'),
        element('div',board.boardSeen?'板面は判読済み。設置位置は未確定。':'標識の実在と板位置は写真未確認。'),
        element('div','補間の根拠：'+basis(board)));
      if(board.distanceWarning)root.append(element('div','A2 400前後は道なりの距離と番号差に約14mのずれがあり、補間位置は参考値です。'));
    }else{
      root.append(element('div','標識の位置（推定）'));
      if(numberInferred)root.append(element('div','板位置を写真から推定。番号は推定。'));
    }
    const details=element('details');
    details.append(element('summary',interpolated?'補間と座標の根拠':'位置と判読の根拠'));
    if(interpolated)details.append(element('div','同一系列で分合流のない区間を道なりに補間。'));
    else{
      details.append(element('div',numberInferred?'保存写真で板位置を照合（番号未判読）':
        board.observed?board.observed+'の保存画像で判読':board.hasReadStatus?'保存画像で板面を判読':'保存画像で照合'));
      details.append(element('div',board.views+'視点'+(Number.isFinite(board.intersectionAngle)?
        '・'+(board.views>2?'最大':'')+'交会角 '+board.intersectionAngle.toFixed(2)+'°':'')));
    }
    details.append(element('div',board.point.map(n=>n.toFixed(7)).join(', ')),
      element('div','比較道路：OpenStreetMap way '+board.way));
    if(board.evidenceNote)details.append(element('div',board.evidenceNote));
    root.append(details);
    return root;
  }
  // © OpenStreetMap contributors, ODbL. Shared-way colour breaks are visual only.
  const colors={B:'#a04330',C:'#6542a4',D:'#236486',D1:'#155899',D2:'#148799',A:'#08736b',A1:'#007f8b',A2:'#009661',B1:'#bb4c1d',B2:'#cc3766',
    C1:'#7240b5',C2:'#a02e91','1号':'#bc7400','2号':'#5442ae','3号':'#147553','4号':'#af3640',link:'#74818d'};
  // layer, display series, way id, [latitude, longitude][]
  const geometry=[
    [0,"1号",149100485,[[34.4486004,132.5411657],[34.4487967,132.5413227],[34.4489327,132.5414315],[34.4490704,132.5415323],[34.4491975,132.5416275],[34.4493126,132.5417198],[34.4494302,132.5418272],[34.4495316,132.5419307],[34.4496263,132.542036]]],
    [0,"1号",1472223414,[[34.4505847,132.545415],[34.4505182,132.5455571],[34.4504681,132.5456955],[34.4504258,132.5458491],[34.4503632,132.5461249],[34.450284,132.546537],[34.4502042,132.5469781]]],
    [0,"2号",105261961,[[34.4495631,132.5421204],[34.4494674,132.5420196],[34.4493482,132.5419055],[34.4492109,132.5417844],[34.4490742,132.5416744],[34.44897,132.541598],[34.4488563,132.5415297],[34.4485049,132.5413659]]],
    [0,"2号",149100482,[[34.4519325,132.5420633],[34.4518036,132.5423105],[34.4517314,132.5424646],[34.4516639,132.5426265],[34.4516069,132.5427998],[34.4515647,132.5429816],[34.4515318,132.5431553],[34.4515022,132.5432766],[34.4514695,132.543372],[34.4514251,132.5434708],[34.4513712,132.5435555],[34.4513204,132.543621]]],
    [0,"3号",114673845,[[34.4486004,132.5411657],[34.4487906,132.5412616],[34.44897,132.5413521],[34.4490942,132.541436],[34.4492209,132.5415316],[34.4493461,132.5416322],[34.4494802,132.5417527],[34.4495903,132.5418621],[34.4496814,132.5419584]]],
    [0,"3号",149100454,[[34.4511375,132.5425273],[34.4512041,132.5424142],[34.4512635,132.5422973],[34.4513414,132.5421432],[34.4514353,132.5419704],[34.4515433,132.5417824],[34.4516468,132.5416055]]],
    [0,"4号",28664557,[[34.44948,132.5422317],[34.4494008,132.542127],[34.4492996,132.5420087],[34.449194,132.5419],[34.44908,132.5417936],[34.4489661,132.5417033],[34.4485049,132.5413659]]],
    [0,"4号",1472223410,[[34.4500318,132.5458982],[34.4502014,132.545218],[34.4502382,132.545055],[34.4502622,132.5449085],[34.4502812,132.5447506],[34.4502911,132.5446235],[34.4502883,132.5444878]]],
    [0,"A",27480388,[[34.4503,132.5424475],[34.4502279,132.5425923],[34.45019,132.5426945],[34.4501676,132.5427806],[34.4501496,132.5428939],[34.4501427,132.5430337],[34.4501493,132.5431634],[34.4501687,132.5433329],[34.4502071,132.5435024],[34.4502609,132.5436806],[34.450321,132.5438364],[34.4503915,132.5439964],[34.4504626,132.5441194],[34.4505435,132.5442433],[34.4506256,132.544349],[34.4507026,132.5444398],[34.4507729,132.5445133],[34.4508499,132.5445802],[34.4509428,132.544644]]],
    [0,"A1",24984232,[[34.4502042,132.5469781],[34.4501049,132.5476301],[34.4500529,132.5480118],[34.4500154,132.5483583],[34.4499933,132.5486924],[34.4499897,132.5491062],[34.4500004,132.5495617],[34.4500202,132.5500164],[34.4500402,132.550481]]],
    [0,"A1",27944981,[[34.4503884,132.5463834],[34.4503281,132.5465405],[34.4502729,132.5467098],[34.4502042,132.5469781]]],
    [0,"A2",27480388,[[34.4509428,132.544644],[34.4510161,132.5446839],[34.4510974,132.5447119],[34.451173,132.5447199],[34.4512679,132.5447128],[34.4513552,132.5446877],[34.4514395,132.5446474],[34.4515172,132.5445869],[34.4515795,132.5445175],[34.4516257,132.5444259],[34.4516547,132.5443319],[34.4516653,132.5442379],[34.4516592,132.5441406],[34.4516284,132.5440457],[34.451582,132.5439659],[34.4515177,132.5438973],[34.4514382,132.543851],[34.4513473,132.5438276],[34.4512636,132.543829],[34.4511946,132.5438514],[34.4511095,132.5439042],[34.4510457,132.5439672],[34.4509969,132.5440412],[34.4509584,132.5441412],[34.4509324,132.5442494],[34.4509203,132.5443588]]],
    [0,"A2",27944981,[[34.4505089,132.5461155],[34.4503884,132.5463834]]],
    [0,"B1",27130661,[[34.4534653,132.5397276],[34.4529496,132.5404232],[34.4525531,132.5410202]]],
    [0,"B1",149100478,[[34.4519532,132.5420935],[34.4518999,132.5422429]]],
    [0,"B2",149100478,[[34.4518999,132.5422429],[34.4518523,132.5424064],[34.4518149,132.5425616],[34.4517827,132.5427233],[34.4517589,132.5428818],[34.4517427,132.543036],[34.451733,132.543185],[34.4517309,132.5433336],[34.4517309,132.5434754],[34.4517363,132.5436241],[34.4517456,132.5437423],[34.451763,132.5438875],[34.4517689,132.5439947],[34.4517735,132.5440962],[34.4517679,132.5442003],[34.4517532,132.544306],[34.451724,132.5444027],[34.4516876,132.5444948],[34.4516364,132.5445749],[34.4515755,132.5446484],[34.4515038,132.54471],[34.451431,132.5447571],[34.451395604,132.5447717315]]],
    [0,"B",149100478,[[34.451395604,132.5447717315],[34.4513502,132.5447905],[34.4512685,132.5448084],[34.451179,132.5448124],[34.451094,132.5447993],[34.4510138,132.5447727],[34.450923,132.5447279],[34.4508175,132.5446602],[34.4507154,132.5445697],[34.450606,132.5444475],[34.4505066,132.5443248],[34.4504223,132.5442061],[34.4503496,132.5440851],[34.4502813,132.543954],[34.4502191,132.5438164],[34.4501711,132.5436843],[34.4501285,132.543544],[34.4500977,132.5434101],[34.4500741,132.5432694],[34.450066,132.5431361],[34.4500653,132.5430021],[34.4500727,132.5428652],[34.4500939,132.5427223],[34.4501207,132.5426032],[34.4501676,132.5424465],[34.4502338,132.5422839]]],
    [0,"C1",149100456,[[34.452286,132.5406648],[34.452617,132.5402402],[34.453089,132.5396713],[34.4534974,132.5391926],[34.4538368,132.5388633]]],
    [0,"C",114673772,[[34.4503,132.5424475],[34.4502715,132.5425444],[34.4502584,132.5426465],[34.4502531,132.5427466],[34.45026,132.5428419],[34.4502885,132.5429287],[34.4503358,132.5430069],[34.4503944,132.5430712],[34.4504658,132.5431166],[34.4505166247,132.54313289]]],
    [0,"C2",114673772,[[34.4505166247,132.54313289],[34.450536,132.5431391],[34.4506178,132.543139],[34.4507057,132.5431217],[34.4507793,132.543085],[34.4508378,132.5430361],[34.4508886,132.5429693],[34.4509285,132.5428937],[34.4509607,132.5427736],[34.451019,132.5425375],[34.451061,132.5423852],[34.4511125,132.5422429],[34.4511719,132.5421123],[34.4512449,132.5419794],[34.4513207,132.5418743],[34.4516026,132.5415556]]],
    [0,"D1",37093187,[[34.4500318,132.5458982],[34.4500744,132.5456602],[34.4500951,132.5454813],[34.4501079,132.5453062],[34.4501115652,132.5451662015]]],
    [0,"D2",37093187,[[34.4501115652,132.5451662015],[34.4501135,132.5450923],[34.4501175,132.5448703],[34.4501131,132.5446487],[34.4501053,132.5444589],[34.450087,132.5442399],[34.4500661,132.5440403],[34.4500361,132.543831],[34.4500006,132.5436406],[34.4499783,132.5435014],[34.4499634,132.5433504],[34.4499628,132.5431865],[34.4499726,132.5430343],[34.4499948,132.5428772],[34.4500060767,132.5428238463]]],
    [0,"D",37093187,[[34.4500060767,132.5428238463],[34.4500309,132.5427064],[34.4500715,132.5425786],[34.4501392,132.5424333],[34.4502338,132.5422839]]],
    [0,"link",204802295,[[34.4502338,132.5422839],[34.4503804,132.5420954],[34.4505944,132.5418679],[34.4517093,132.5405687],[34.4518169,132.5405073]]],
    [0,"D1",454645944,[[34.4498384,132.5485368],[34.4498346,132.5477845],[34.4498485,132.5473727],[34.4498663,132.5470359],[34.4499001,132.5466949],[34.4499318,132.5464465],[34.4499819,132.5461611],[34.4500318,132.5458982]]],
    [0,"link",1472223412,[[34.4518169,132.5405073],[34.4517628,132.5406611],[34.4506636,132.5419551],[34.4504577,132.542204],[34.4503644,132.5423363],[34.4503,132.5424475]]],
    [1,"2号",105261979,[[34.4513204,132.543621],[34.4512466,132.5436907],[34.4511659,132.5437456],[34.4510747,132.5437837],[34.4509788,132.5438018],[34.4508816,132.5438037],[34.4507978,132.5437932],[34.4507182,132.5437713],[34.4506413,132.5437288],[34.4505586,132.5436621],[34.4504887,132.5435843],[34.4504205,132.5434826],[34.4503665,132.5433785],[34.4502446,132.5431288],[34.4501583,132.5429627],[34.4500573,132.5427892],[34.4499547,132.5426218],[34.4498648,132.5424902],[34.4497618,132.542355],[34.4496409,132.5422095],[34.4495631,132.5421204]]],
    [1,"2号",1472223411,[[34.4520719,132.5418081],[34.4519325,132.5420633]]],
    [1,"3号",114673516,[[34.4496814,132.5419584],[34.4502033,132.542529],[34.4503075,132.5426318],[34.4504003,132.5427042],[34.4504954,132.5427611],[34.4505878,132.5427897],[34.4506856,132.5427991],[34.4507801,132.5427903],[34.4508722,132.5427649],[34.4509486,132.5427255],[34.4510233,132.5426634],[34.4510833,132.5426004],[34.4511375,132.5425273]]],
    [1,"3号",149100455,[[34.4516468,132.5416055],[34.4520422,132.5409842]]],
    [1,"4号",28664559,[[34.4502883,132.5444878],[34.4502736,132.5443395],[34.4502475,132.5441864],[34.4502066,132.5440282],[34.4501473,132.5438269],[34.4500779,132.5436096],[34.4499645,132.5432769],[34.4498488,132.5429654],[34.4497202,132.5426623],[34.449613,132.5424523],[34.44948,132.5422317]]],
    [1,"A2",27944980,[[34.4509203,132.5443588],[34.4509149,132.5445217],[34.4509052,132.5447004],[34.4508881,132.5448852],[34.4508603,132.5450781],[34.4508222,132.5452551],[34.4507772,132.5454304],[34.4507215,132.5455993],[34.4506662,132.5457484],[34.4505939,132.5459316],[34.4505089,132.5461155]]],
    [1,"B1",27944971,[[34.4520719,132.5418081],[34.4519532,132.5420935]]],
    [1,"B1",105261978,[[34.4525531,132.5410202],[34.4523033,132.5414098],[34.4520719,132.5418081]]],
    [1,"C1",114673575,[[34.4516026,132.5415556],[34.4520422,132.5409842]]],
    [1,"C1",1472223413,[[34.4520422,132.5409842],[34.452286,132.5406648]]],
    [2,"1号",24238057,[[34.4496263,132.542036],[34.450771,132.5432842],[34.4509442,132.543477],[34.4510407,132.5435999],[34.451106,132.5437026],[34.4511515,132.5438056],[34.451186,132.5439037],[34.451211,132.5440136],[34.4512214,132.5441395],[34.4512198,132.5442669],[34.4512086,132.5443765],[34.451184,132.5444821],[34.4511515,132.5445748],[34.4511058,132.5446648],[34.451054,132.5447548],[34.4509898,132.5448469],[34.4508984,132.5449678],[34.4507995,132.5450852],[34.4507218,132.545188],[34.4506529,132.5452941],[34.4505847,132.545415]]]
  ];
  const roadBounds=L.latLngBounds(geometry.flatMap(g=>g[3]));
  const boardBounds=L.latLngBounds(boards.map(board=>board.point));
  // Most visits never zoom in on this IC. Build its road layers only on
  // the first visit, and marker elements only as each board enters the map.
  let streets;
  function makeStreets(){
    const group=L.layerGroup();
    for(const layer of new Set(geometry.map(g=>g[0]))){
      for(const edge of [true,false]){
        for(const [z,series,way,path] of geometry){
          if(z!==layer)continue;
          L.polyline(path,{interactive:false,smoothFactor:0,weight:edge?9:6,
            color:edge?'#fff':colors[series],opacity:edge?0.94:0.92,
            rampWay:way,rampSeries:series,rampEdge:edge,
            className:'kp-ramp-road',attribution:!edge&&way===454645944?'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>':null
          }).addTo(group);
        }
      }
    }
    return group;
  }
  // Use the existing Google Map control without changing mainline selection or PIN data.
  let selected=null;
  const google=document.getElementById('gmap');
  const defaultTitle=google.title;
  function selectRamp(board){
    selected=board;
    google.disabled=!selected&&!pickedKp;
    google.title=board?readLabel(board)+' をGoogleマップで開く':defaultTitle;
    window.dispatchEvent(new CustomEvent('kpmap-ramp-selected'));
  }
  function dismissRamp(){if(selected)markers.get(selected).closePopup();}
  window.addEventListener('kpmap-kp-selected',dismissRamp);
  q.addEventListener('input',dismissRamp,true);
  r.addEventListener('change',dismissRamp,true);
  const markers=new Map();
  function makeMarker(board){
    const icon=element('div',null,'kp-ramp-kp-icon');
    const label=element('span',board.label,'detail-label kp-ramp-kp-label');
    if(board.prefixEstimated)label.dataset.prefixEstimated='';
    if(board.labelStatus)label.dataset.kpStatus=board.labelStatus;
    icon.style.setProperty('--ramp-color',colors[seriesOf(board)]);
    icon.append(element('i',null,'kp-ramp-kp-leader'),label);
    const marker=L.marker(board.point,{
      pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,zIndexOffset:250,
      title:facility+' ランプKP '+readLabel(board),
      icon:L.divIcon({className:'kp-ramp-kp-marker'+(board.labelStatus?' kp-ramp-kp-'+board.labelStatus:''),iconSize:[20,20],iconAnchor:[10,10],popupAnchor:[0,-22],html:icon})
    }).bindPopup(()=>content(board),{autoPan:false,className:'kp-ramp-kp-popup'});
    marker.on('add',()=>marker.getElement()?.style.setProperty('--ramp-color',colors[seriesOf(board)]));
    marker.on('popupopen popupclose',event=>{
      const opened=event.type==='popupopen';
      marker.getElement()?.classList.toggle('is-selected',opened);
      if(opened||selected===board)selectRamp(opened?board:null);
    });
    markers.set(board,marker);
    return marker;
  }
  // Keep the map pins at the actual board positions. Move only the labels
  // when nearby boards compete for the same tap area.
  const halfWidth=37,halfHeight=16;
  const collides=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
  const rect=(x,y,w,h)=>({left:x-w,right:x+w,top:y-h,bottom:y+h});
  const offsets=[[0,-32],[0,32],[-49,0],[49,0],[-48,-32],[48,-32],[-48,32],[48,32],[0,-68],[0,68],[-83,-32],[83,-32],[-83,32],[83,32]];
  // Keep a single short-series landmark where no whole hundred exists.
  const landmarks=new Set();
  for(const members of ramps.values()){
    const hundreds=members.filter(b=>boardNumber(b)%100===0);
    for(const board of hundreds.length?hundreds:[members[0]])landmarks.add(board.label);
  }
  // Known end boards on connected ramps. These labels do not define a new KP boundary.
  const transitions=[["B1 520","B2 600"],["A 300","A2 320"],["A1 620","A2 740","1号 600"],["C2 320","C1 400"],["B2 380","B 340"],["C 120","C2 160"],["D1 400","D2 320"],["D2 120","D 100"]];
  const edgeOffsets=[[0,34],[0,-34],[-56,0],[56,0],[-48,34],[48,34],[-48,-34],[48,-34],
    ...[70,-70,106,-106].flatMap(y=>[0,-48,48,-88,88].map(x=>[x,y])),
    ...[-90,90].flatMap(x=>[0,36,-36].map(y=>[x,y])),
    ...[48,84,120,156].flatMap(y=>[0,-28,28,-60,60,-95,95,-120,120].flatMap(x=>[[x,y],[x,-y]]))];
  function placeLabels(visible){
    const size=map.getSize();
    const occupied=visible.map(({p})=>rect(p.x,p.y,9,9));
    const zoom=map.getZoom();
    const limit=zoom<17?5:zoom<18?10:16;
    const byLabel=new Map(visible.map(v=>[v.board.label,v]));
    const placements=new Map(),priority=new Set();
    const candidates=({p},choices)=>choices.map(([dx,dy])=>{
      const x=p.x+dx,y=p.y+dy;
      return {x,y,area:rect(x,y,halfWidth,halfHeight)};
    }).filter(({area})=>area.left>=3&&area.right<=size.x-3&&area.top>=3&&area.bottom<=size.y-3&&
      !occupied.some(r=>collides(area,r)));
    const groups=transitions.map(labels=>labels.map(l=>byLabel.get(l)).filter(Boolean))
      .filter(group=>group.length>=1&&(!active||group.some(v=>seriesOf(v.board)===active)));
    const distance=group=>Math.min(...group.map(({p})=>Math.hypot(p.x-size.x/2,p.y-size.y/2)));
    groups.sort((a,b)=>Number(a.length===1)-Number(b.length===1)||distance(a)-distance(b));
    for(const group of groups){
      for(const v of group)priority.add(v.board.label);
      if(placements.size+group.length>limit)continue;
      const options=group.map(v=>candidates(v,edgeOffsets));
      // Reserve all labels together so a normal 100 m label cannot crowd out one side.
      const plan=[];
      function fit(i){
        if(i===group.length)return true;
        for(const choice of options[i]){
          if(plan.some(p=>collides(p.area,choice.area)))continue;
          plan.push(choice);
          if(fit(i+1))return true;
          plan.pop();
        }
        return false;
      }
      if(fit(0))group.forEach((v,i)=>{
        placements.set(v.board.label,plan[i]);
        occupied.push(plan[i].area);
      });
    }
    for(const v of visible){
      const {board}=v;
      if(placements.size>=limit)break;
      if(priority.has(board.label)||!landmarks.has(board.label)||(active&&active!==seriesOf(board)))continue;
      const choice=candidates(v,offsets.slice(0,8))[0];
      if(choice){placements.set(board.label,choice);occupied.push(choice.area);}
    }
    for(const {marker,p,board} of visible){
      const icon=marker.getElement();
      if(!icon)continue;
      const chosen=placements.get(board.label);
      const counterpart=priority.has(board.label)&&!!chosen;
      const opacity=active&&active!==seriesOf(board)&&!counterpart?0.53:1;
      if(marker.options.opacity!==opacity)marker.setOpacity(opacity);
      icon.classList.toggle('kp-ramp-kp-pin-only',!chosen);
      if(!chosen)continue;
      const {x,y,area}=chosen;
      const dx=Math.max(area.left,Math.min(area.right,p.x))-p.x;
      const dy=Math.max(area.top,Math.min(area.bottom,p.y))-p.y;
      for(const [key,value] of Object.entries({
        x:(x-p.x)+'px',y:(y-p.y)+'px',length:Math.hypot(dx,dy)+'px',angle:Math.atan2(dy,dx)+'rad'
      }))icon.style.setProperty('--ramp-'+key,value);
    }
  }
  let hasVisibleBoards=false;
  function sync(){
    const bounds=map.getZoom()>=minZoom&&map.getBounds();
    const draw=bounds&&bounds.intersects(roadBounds);
    if(!draw&&active){clearSeries();return;}
    if(draw){
      streets??=makeStreets();
      if(!map.hasLayer(streets))streets.addTo(map);
    }else if(streets&&map.hasLayer(streets))streets.remove();
    // Board estimates can extend beyond the road geometry. Give the broad
    // phase a two-pixel margin for Leaflet's rounding before rotation.
    const size=map.getSize();
    if(!bounds||!bounds.pad(2/Math.max(1,Math.min(size.x,size.y))).intersects(boardBounds)){
      if(hasVisibleBoards)for(const marker of markers.values())marker.remove();
      hasVisibleBoards=false;
      return;
    }
    const visible=[];
    for(const board of boards){
      const p=map.latLngToContainerPoint(board.point);
      if(p.x>=0&&p.x<=size.x&&p.y>=0&&p.y<=size.y){
        const marker=markers.get(board)||makeMarker(board);
        if(!map.hasLayer(marker))marker.addTo(map);
        const selected=seriesOf(board)===active;
        // Keep the selected road accessible at stacked crossings such as A 120 / 2号 200.
        const offset=selected?500:250;
        if(marker.options.zIndexOffset!==offset)marker.setZIndexOffset(offset);
        marker.getElement()?.classList.toggle('kp-ramp-active',selected);
        visible.push({board,marker,p});
      }else markers.get(board)?.remove();
    }
    hasVisibleBoards=visible.length>0;
    if(!hasVisibleBoards)return;
    // Prefer one landmark per series before placing a second.
    const seen=new Set(),first=[],more=[];
    for(const v of visible){
      const series=seriesOf(v.board);
      if(landmarks.has(v.board.label)&&!seen.has(series)){seen.add(series);first.push(v);}
      else more.push(v);
    }
    placeLabels(first.concat(more));
  }
  let active='';
  function highlight(series){
    active=series;
    streets?.eachLayer(line=>{
      const {rampEdge:edge,rampSeries:key}=line.options;
      const picked=series===key,muted=series&&!picked;
      line.setStyle({weight:(edge?9:6)+(picked?3:0),opacity:muted?0.28:edge?0.94:0.92});
    });
    sync();
  }
  function clearSeries(){if(active)highlight('');}
  function reveal(event){
    const action=event.target.closest?.('[data-kp-ramp-action]');
    if(!action)return;
    const series=action.dataset.kpRampAction;
    if(series&&!ramps.has(series))return;
    event.preventDefault();
    const dialog=action.closest('dialog');
    if(dialog?.open)dialog.close();
    map.closePopup();
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));
    const extent=L.latLngBounds(geometry.filter(g=>!series||g[1]===series).flatMap(g=>g[3]));
    for(const b of boards)if(!series||seriesOf(b)===series)extent.extend(b.point);
    const size=map.getSize();
    const pad=L.point(24,Math.min(65,size.y*0.12));
    const zoom=Math.min(19,Math.max(minZoom,map.getBoundsZoom(extent,false,pad.multiplyBy(2))));
    map.stop().setView(extent.getCenter(),zoom,{animate:false});
    highlight(series);
  }
  function appendFacility(root,key,item){
    if(key!==road||root.dataset.facilityName!==facility||!['IC','motorway_junction'].includes(item.type))return;
    const list=element('div',null,'kp-ramp-kp-actions');
    list.setAttribute('role','group');list.setAttribute('aria-label','ランプを選択');
    for(const series of [...orderedSeries,'']){
      const destination=series&&ramps.get(series)[0].destination;
      const title=series?(seriesTitles[series]||[series,destination].filter(Boolean).join('｜')):'全ランプを表示';
      const button=element('button',series||'全体','kp-ramp-road-choice');
      button.type='button';button.dataset.kpRampAction=series;
      button.title=title;button.setAttribute('aria-label',title);
      button.style.setProperty('--road-color',colors[series]||colors.link);
      list.append(button);
    }
    root.append(list);
  }
  map.on('click',clearSeries);
  document.addEventListener('click',reveal);
  map.on('moveend zoomend rotate resize',sync);
  map.on('unload',()=>{
    window.removeEventListener('kpmap-kp-selected',dismissRamp);
    q.removeEventListener('input',dismissRamp,true);
    r.removeEventListener('change',dismissRamp,true);
    map.off('click',clearSeries);
    document.removeEventListener('click',reveal);
    map.off('moveend zoomend rotate resize',sync);
    for(const marker of markers.values())marker.remove();
  });
  window.KPMAPRampKP={appendFacility,get selected(){return selected;}};
  sync();
})();
