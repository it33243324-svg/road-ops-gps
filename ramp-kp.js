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
  const boards=[...existingBoards,...addedBoards,...nextBoards.map(board=>({
    ...board,hasReadStatus:!board.labelStatus,destination:seriesOf(board)==='A2'?'福山・岡山・広島空港方面':existingDirections.get(seriesOf(board))
  }))];
  const seriesTitles={A:'A｜E2上り入口',A2:'A2｜福山・岡山・広島空港方面',B1:'B1｜広島東方面',B2:'B2｜広島東方面'};
  const ramps=boards.reduce((groups,board)=>{
      const series=seriesOf(board);
      if(!groups.has(series))groups.set(series,[]);
      groups.get(series).push(board);
      return groups;
    },new Map());
  const seriesOrder=['A','A1','A2','B1','B2','C1','C2','1号','2号','3号','4号'];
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
        element('div','標識の実在と板位置は写真未確認。'),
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
      element('div','OpenStreetMap way '+board.way));
    if(board.evidenceNote)details.append(element('div',board.evidenceNote));
    root.append(details);
    return root;
  }
  const markers=new Map(boards.map(board=>{
    const icon=element('div',null,'kp-ramp-kp-icon');
    const label=element('span',board.label,'detail-label kp-ramp-kp-label');
    if(board.prefixEstimated)label.dataset.prefixEstimated='';
    if(board.labelStatus)label.dataset.kpStatus=board.labelStatus;
    icon.append(element('i',null,'kp-ramp-kp-leader'),label);
    const marker=L.marker(board.point,{
      pane:'facilityPane',keyboard:true,bubblingMouseEvents:false,zIndexOffset:250,
      title:facility+' ランプKP '+readLabel(board),
      icon:L.divIcon({className:'kp-ramp-kp-marker'+(board.labelStatus?' kp-ramp-kp-'+board.labelStatus:''),iconSize:[20,20],iconAnchor:[10,10],popupAnchor:[0,-22],html:icon})
    }).bindPopup(()=>content(board),{autoPan:false,className:'kp-ramp-kp-popup'});
    marker.on('popupopen popupclose',event=>marker.getElement()?.classList.toggle('is-selected',event.type==='popupopen'));
    return [board.label,{board,marker}];
  }));
  // Keep the map pins at the actual board positions. Move only the labels
  // when nearby boards compete for the same tap area.
  const halfWidth=37,halfHeight=16;
  const collides=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
  const rect=(x,y,w,h)=>({left:x-w,right:x+w,top:y-h,bottom:y+h});
  const offsets=[[0,-32],[0,32],[-49,0],[49,0],[-48,-32],[48,-32],[-48,32],[48,32],[0,-68],[0,68],[-83,-32],[83,-32],[-83,32],[83,32]];
  // Dense ramps need more rows than an isolated pair of boards. Keep the
  // nearby placements first; use farther ones only if those are occupied.
  const overflowOffsets=[0,-42,42,-84,84,-126,126,-168,168].flatMap(dx=>
    [-68,68,-104,104,-140,140,-176,176].map(dy=>[dx,dy])
  ).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
  const candidates=[...offsets,...overflowOffsets];
  function placeLabels(visible){
    const size=map.getSize();
    const occupied=visible.map(({p})=>rect(p.x,p.y,10,10));
    for(const {marker,p} of visible){
      const icon=marker.getElement();
      if(!icon)continue;
      let score=Infinity,chosen;
      for(const [dx,dy] of candidates){
        const x=Math.max(halfWidth+3,Math.min(size.x-halfWidth-3,p.x+dx));
        const y=Math.max(halfHeight+3,Math.min(size.y-halfHeight-3,p.y+dy));
        const area=rect(x,y,halfWidth,halfHeight);
        const hits=occupied.reduce((n,r)=>n+Number(collides(area,r)),0);
        const rank=hits*1000+Math.hypot(x-p.x-dx,y-p.y-dy);
        if(rank<score){score=rank;chosen={x,y,area};}
        if(rank===0)break;
      }
      // In particularly dense views, try the edges of occupied boxes as
      // well. This finds free space without needing to move a board's pin.
      if(score>=1000&&visible.length<=65){
        const xs=[halfWidth+3,size.x-halfWidth-3,p.x],ys=[halfHeight+3,size.y-halfHeight-3,p.y];
        for(const r of occupied){
          xs.push(r.left-halfWidth-4,r.right+halfWidth+4);
          ys.push(r.top-halfHeight-4,r.bottom+halfHeight+4);
        }
        let distance=Infinity;
        for(const x of new Set(xs)){
          if(x<halfWidth+3||x>size.x-halfWidth-3)continue;
          for(const y of new Set(ys)){
            if(y<halfHeight+3||y>size.y-halfHeight-3)continue;
            const k=(x-p.x)**2+(y-p.y)**2;
            if(k>=distance)continue;
            const area=rect(x,y,halfWidth,halfHeight);
            if(occupied.some(r=>collides(area,r)))continue;
            chosen={x,y,area};distance=k;
          }
        }
      }
      const {x,y,area}=chosen;
      const hasRoom=!occupied.some(r=>collides(area,r));
      icon.classList.toggle('kp-ramp-kp-pin-only',!hasRoom);
      if(!hasRoom)continue;
      occupied.push(area);
      const dx=Math.max(area.left,Math.min(area.right,p.x))-p.x;
      const dy=Math.max(area.top,Math.min(area.bottom,p.y))-p.y;
      for(const [key,value] of Object.entries({
        x:(x-p.x)+'px',y:(y-p.y)+'px',length:Math.hypot(dx,dy)+'px',angle:Math.atan2(dy,dx)+'rad'
      }))icon.style.setProperty('--ramp-'+key,value);
    }
  }
  function sync(){
    const size=map.getSize(),closeEnough=map.getZoom()>=minZoom,visible=[];
    for(const entry of markers.values()){
      const {board,marker}=entry;
      const p=closeEnough&&map.latLngToContainerPoint(board.point);
      if(p&&p.x>=0&&p.x<=size.x&&p.y>=0&&p.y<=size.y){
        if(!map.hasLayer(marker))marker.addTo(map);
        visible.push({...entry,p});
      }else if(map.hasLayer(marker))marker.remove();
    }
    placeLabels(visible);
  }
  function reveal(event){
    const action=event.target.closest?.('[data-kp-ramp-action]');
    const entry=markers.get(action?.dataset.kpRampAction);
    if(!entry)return;
    const {board,marker}=entry;
    event.preventDefault();
    const dialog=action.closest('dialog');
    if(dialog?.open)dialog.close();
    map.closePopup();
    window.dispatchEvent(new CustomEvent('kpmap-browse-map'));
    map.stop().setView(board.point,Math.max(17,map.getZoom()),{animate:false});
    sync();
    marker.openPopup();
    marker.getElement()?.focus({preventScroll:true});
  }
  // Both the compact facility popup and the official IC dialog (which clones
  // the summary) use the same action. The existing diagram stays untouched.
  function appendFacility(root,key,item){
    if(key!==road||root.dataset.facilityName!==facility||!['IC','motorway_junction'].includes(item.type))return;
    const list=element('div',null,'kp-ramp-kp-actions');
    list.setAttribute('role','group');list.setAttribute('aria-label','ランプKPを地図で見る');
    for(const series of orderedSeries){
      const members=ramps.get(series).slice().sort((a,b)=>boardNumber(a)-boardNumber(b));
      const title=seriesTitles[series]||series+'｜'+members[0].destination;
      const group=element('section',null,'kp-ramp-kp-group');
      group.setAttribute('aria-label',title);
      group.dataset.rampSeries=series;
      group.append(element('div',title,'kp-ramp-kp-group-title'));
      const buttons=element('div',null,'kp-ramp-kp-buttons');
      for(const board of members){
        const button=element('button',board.label,'kp-ramp-kp-action');
        button.type='button';button.dataset.kpRampAction=board.label;
        if(board.prefixEstimated)button.dataset.prefixEstimated='';
        if(board.labelStatus)button.dataset.kpStatus=board.labelStatus;
        if(board.labelStatus==='interpolated')button.title='補間の根拠：'+basis(board);
        button.setAttribute('aria-label','ランプKP '+readLabel(board)+' を地図で見る');
        buttons.append(button);
      }
      group.append(buttons);list.append(group);
    }
    root.append(list);
  }
  document.addEventListener('click',reveal);
  map.on('moveend zoomend rotate resize',sync);
  map.on('unload',()=>{
    document.removeEventListener('click',reveal);
    map.off('moveend zoomend rotate resize',sync);
    for(const {marker} of markers.values())marker.remove();
  });
  window.KPMAPRampKP={appendFacility};
  sync();
})();
