(() => {
'use strict';

const EXT = 'hibiya-director-panel';
const META_KEY = 'hibiyaDirector';
const POS_KEY = 'hibiyaDirectorFabPositionV13';
const PROMPT_PERSIST = 'hibiya-director-persistent';
const PROMPT_ONCE = 'hibiya-director-once';
const EXT_BASE_URL = (() => {
    try {
        const src = document.currentScript?.src || '';
        return src ? src.slice(0, src.lastIndexOf('/') + 1) : '';
    } catch { return ''; }
})();

// v3.7.5：整个校园世界的正式游戏起点。
// v3.8.3：起点校准只负责“新聊天真正开场”。旧聊天/已推进剧情即使MVU短暂缺字段，也绝不再把location/current_scene写回开场。
// v3.8.4：新增“一次性推动当前剧情 / 世界主动事件”，并用已有 fatigue / physical_condition 承接熬夜后的现实影响。
// v3.8.5：世界时间单一真源。持续识别旧版 2026-04-08 07:50 开学初始化污染，优先从上一楼层MVU恢复最近可信世界状态。
const GAME_START_WORLD = Object.freeze({
    date: '2026-03-28',
    weekday: '星期六',
    time: '15:30',
    location: '藤原千夏家门前',
    locationId: 'fujiwara_home',
    currentScene: '陈予哲站在藤原千夏家门前，游戏正式开始。',
});

// v3.8.5：已经废弃的旧版开学日初始化签名。
// 注意：4月8日本身未来仍可能被剧情真正走到，因此不能仅凭日期判错；
// 必须同时匹配这一整组旧初始化字段，并结合上一楼层可信状态/最近正文判断。
const LEGACY_WORLD_BOOTSTRAP = Object.freeze({
    date: '2026-04-08',
    weekday: '星期三',
    time: '07:50',
    location: '东京都立日比谷高等学校',
    sceneNeedles: ['转学第一天', '正式进入日比谷高校'],
});

// v3.9.0：剧情时间结算与东京自然环境同步。
// v3.10.0：新增与四大主页面平行的“待办事项”，作为私人约定账本；不接管赛事/校历日程。
// v3.10.1：补强同一人物多约定消歧：每个事项永久唯一todo_id，所有已有事项操作优先按todo_id精确定位。
// v3.10.2：新增玩家时间主权与未授权跳时保护：NPC镜头不得擅自吞掉主角可支配时间；正文绝对时间锚点与世界时钟强校验。
// v3.10.4：关系结算加入“新鲜原因凭证”保护。自然剧情若修改关系数值/阶段却未同步写入新的 relationship_change_reason，面板自动回滚该角色本轮关系改动；关系历史不再拿长期 relationship_notes 冒充本轮原因。
// v3.10.7：修复“未来对白钟点被误算成当前时间”与“旧current_scene继续给时间引擎授权”的联动问题；current_scene改为实时活动标签，并对明显陈旧标签做保守修正。
// v3.10.8：时间结算改为“玩家/系统权威来源优先”。普通生成中AI自行写出的手机钟点、旁白绝对时刻、HIBIYA target_time均不再拥有推进世界时钟的权力；长耗时必须由本轮玩家行动且正文实际执行该行动共同证明，并增加结算写回校验以避免UI诊断与最新MVU时钟分裂。
// v3.10.9：修正v3.10.8过度隔离AI钟点导致的“正文明确写18:29、面板仍18:06”。正文中高置信度的当前时刻锚点现在用于强制正文/世界时钟一致；它不等于玩家授权。若锚点跨越超过本轮可解释耗时，先临时同步到正文时刻并标记未授权跳时，重生成/换候选自动回滚，继续发送新消息则视为接受本轮。未来约定钟点仍不会误触发。
// v3.10.10：时间快进的自选日期/时间区新增显式“重置日期和时间”按钮，一键同时清空两个输入，避免仅依赖浏览器原生日期清除控件而时间字段无法方便复位。
// v3.10.11：将自然环境/季节摘要与时间结算诊断从“世界状态”移动到“当前状态”的时间卡；新增当前时间与自然环境手动修正器，可保存人工校正、按当前日期时间重算自然环境，或一键恢复编辑器为系统自动值。人工校正写回MVU后立即恢复自动推进，不建立第二套时钟。
// v3.10.13：修复中文“裸一点”歧义。仅在明确时钟语境下把“一点/1点”解析为钟点；“有一点、一点也不、一点时间、差一点、一点一点”等普通语义绝不再触发次日01:00。
// v3.10.14：关系变化改为三级校验：显式relationship_change_reason优先；漏填时可依据本轮正文自动补证并只保留有正文支持的小幅字段变化；显式凭证与正文依据都不存在时才回滚，避免合法互动被“无凭证”误伤。
// v3.10.16：主角代行与对白长度彻底脱钩。默认改为“自然代行”；有限/自然代行都允许符合主角声线的完整普通交流，不再注入“极短回应/一句很短回答”。旧版保存为“有限代行”的聊天首次加载本版时自动迁移为“自然代行”，避免历史默认继续污染主角对白。
// v3.10.18：导演续演入口修复。最后一条可见正文来自AI时，所有自动触发型导演按钮改走 Continue generation；最后一条来自用户时才走 Normal。续演失败时不再降级为普通发送，避免自动攻略/降值/推动剧情重新回答上一条用户消息并整段复刻上一幕。
// v3.10.20：修复“最新玩家消息被旧AI正文锚点覆盖”的根因。导演连续性锚点现在永远取聊天最末端可见叙事消息；若最后一条是玩家输入，必须直接承接该动作/对白，不能退回上一条AI结尾。关系自动驾驶同时禁止先写目标离场再以“无新接触”判failed。
// v3.10.22：恢复关系自动驾驶/自动攻略/自动降值入口，并将自然攻略难度再降低一档。关系正向反馈采用更偏动漫恋爱游戏的轻松累计：有来有回的愉快互动更容易涨亲近，日常依赖更容易涨信任，明确少女式特殊反应更容易涨恋爱；仍不允许无互动刷分或按数值自动跳关系阶段。
// v3.10.23：修复‘时间结算已识别/已提交，但顶部当前时间仍停在旧MVU值’。新增短期权威时间提交镜像：结算成功后立即作为当前状态与后续时间事务的有效时钟，同时持续把同一时刻修复写回最新MVU；只有确认MVU已追上（或被更晚权威时间取代）后才自动清除，不建立长期第二时钟。
// v3.10.19：不再依赖 Continue prefill 作为导演续演主入口。部分中转/模型会把 Continue 当成‘重新生成完整助手回复’并把整段旧正文再次附加。AI正文后触发导演按钮时，改用 quiet-to-loud 独立生成下一段新正文，再作为新的助手消息写入聊天；同时加入旧正文回声剥离兜底。
// 世界当前时钟最终仍落盘在最新楼层 MVU 的 stat_data.世界状态；
// v3.10.23 允许metadata短暂保存“刚提交、MVU尚未追上”的同一权威时刻，专门跨越异步写回竞态；MVU追上后自动清除，因此不是第二套长期时钟。
const TIME_ENGINE_VERSION = 5;
const TIME_MARKER_NAME = 'HIBIYA_TIME_RESULT';
const TOKYO_GEO = Object.freeze({ lat: 35.6762, lng: 139.6503, timezoneHours: 9 });
const TOKYO_MONTHLY_MEAN_C = Object.freeze([6, 7, 11, 16, 20, 23, 27, 28, 25, 19, 14, 9]);
const TIME_AUTO_MAX_MINUTES = 7 * 24 * 60;
const TIME_UNAUTHORIZED_JUMP_DEFAULT_CAP = 6;
const TIME_ANCHOR_CONTEXT_WINDOW = 28;
const TIME_COMMIT_STABILIZE_MS = 15000;
const SUPPORTED_WEATHER = new Set(['晴', '晴间多云', '多云', '阴', '小雨', '中雨', '大雨', '雷阵雨', '小雪', '中雪', '大雪', '雨夹雪', '雾']);


// v3.10.1：私人待办 / 已成立约定账本（多约定唯一事项版）。
// 待办只保存在当前聊天 metadata；世界时钟仍只读取最新楼层 MVU，绝不建立第二套日程或时间源。
// 同一人物可同时拥有任意数量的待办；person仅是关联字段，todo_id才是唯一事项标识。
const TODO_ENGINE_VERSION = 2;
const TODO_MARKER_NAME = 'HIBIYA_TODO_RESULT';
const TODO_MAX_ITEMS = 120;
const TODO_MAX_ACTIVE_PROMPT = 24;
const TODO_EXPIRE_GRACE_MINUTES = 90;



// ============================================================
// v3.8.0 东京自由行动地图
// - 自绘 OSM Slippy Map：不依赖 Leaflet / 外部 JS，仅请求公开地图瓦片。
// - 公共地点默认可见；五女主私人住宅除藤原家外，必须由剧情明确获得地址/定位或亲自抵达后解锁。
// - “前往”不是瞬移：地图只下达一次性移动导演命令，生成完成后才统一结算世界时间与地点。
// ============================================================

const MAP_TILE_SIZE = 256;
const MAP_MIN_ZOOM = 10;
const MAP_MAX_ZOOM = 18;
const MAP_DEFAULT_VIEW = Object.freeze({ lat: 35.6812, lng: 139.7555, zoom: 12 });

const MAP_CATEGORY_META = Object.freeze({
    school:     { icon: '🏫', label: '学校' },
    home:       { icon: '🏠', label: '住宅' },
    basketball: { icon: '🏀', label: '篮球' },
    transport:  { icon: '🚉', label: '交通' },
    daily:      { icon: '🍴', label: '日常' },
    shopping:   { icon: '🛍', label: '商业' },
    leisure:    { icon: '🌳', label: '散步' },
    shrine:     { icon: '⛩', label: '神社' },
    entertainment:{ icon: '🎬', label: '娱乐' },
    event:      { icon: '🎆', label: '活动' },
    landmark:   { icon: '🗼', label: '地标' },
});

// 地点数据集中放在这里。以后新增地点只需追加记录，不必改地图引擎。
// 私人住宅坐标均为“游戏用区域锚点”，不是现实个人住址。
let MAP_LOCATIONS = Object.freeze([
    {id:'fujiwara_home',name:'藤原千夏家',category:'home',lat:35.6817,lng:139.7328,minZoom:12,private:true,fictional:true,aliases:['藤原千夏家','藤原家','千夏家','藤原千夏家门前'],area:'纪尾井町周边',description:'藤原千夏的家庭住所。地图中的位置仅作为游戏世界住宅锚点，不对应现实个人门牌。',uses:['当前开场地点','家庭日常','回家与接送'],worldbook:['藤原家','纪尾井町']},
    {id:'shiraishi_mio_home',name:'白石澪家',category:'home',lat:35.6422,lng:139.7082,minZoom:12,private:true,fictional:true,hiddenUntilDiscovered:true,aliases:['白石澪家','白石家','澪家'],area:'目黑区方向',description:'白石澪的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。',uses:['私人住宅'],worldbook:['白石澪']},
    {id:'tachibana_aoi_home',name:'橘葵家',category:'home',lat:35.6995,lng:139.6758,minZoom:12,private:true,fictional:true,hiddenUntilDiscovered:true,aliases:['橘葵家','橘家','葵家'],area:'中野区方向',description:'橘葵的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。',uses:['私人住宅'],worldbook:['橘葵']},
    {id:'miura_kaho_home',name:'三浦夏帆家',category:'home',lat:35.6892,lng:139.8042,minZoom:12,private:true,fictional:true,hiddenUntilDiscovered:true,aliases:['三浦夏帆家','三浦家','夏帆家'],area:'墨田区方向',description:'三浦夏帆的私人住宅。只有陈予哲明确获得具体地址/定位或实际到达后才显示。',uses:['私人住宅'],worldbook:['三浦夏帆']},
    {id:'mikage_reina_home',name:'御影玲奈家',category:'home',lat:35.5966,lng:139.6685,minZoom:12,private:true,fictional:true,hiddenUntilDiscovered:true,aliases:['御影玲奈家','御影家','玲奈家','御影邸'],area:'田园调布方向',description:'御影玲奈的家庭宅邸。知道位置不代表可以随意进入；是否能入内由当前剧情、邀请与家庭安保条件决定。',uses:['私人宅邸','家庭剧情'],worldbook:['御影玲奈']},

    {id:'hibiya_high_school',name:'东京都立日比谷高等学校',category:'school',lat:35.6768,lng:139.7425,minZoom:10,aliases:['日比谷高校','东京都立日比谷高等学校','学校'],area:'永田町',description:'主要校园舞台。上课、班级生活、校园活动与男子篮球部日常都以这里为核心。',uses:['上课','班级互动','部活','校园活动'],worldbook:['日比谷高校','永田町']},
    {id:'hibiya_school_gate',name:'日比谷高校校门',category:'school',lat:35.6764,lng:139.7420,minZoom:15,parent:'hibiya_high_school',aliases:['日比谷高校校门','校门'],area:'日比谷高校',description:'到校、放学、等人和社团集合的固定校园节点。',uses:['到校','放学','等人','集合'],worldbook:['校门']},
    {id:'hibiya_gym',name:'日比谷高校体育馆',category:'basketball',lat:35.6772,lng:139.7427,minZoom:15,parent:'hibiya_high_school',aliases:['日比谷高校体育馆','体育馆','篮球馆'],area:'日比谷高校',description:'男子篮球部最常使用的训练空间，也承担体育课和学校其他活动。',uses:['篮球训练','体育课','校内比赛'],worldbook:['体育馆','篮球部']},
    {id:'hibiya_field',name:'日比谷高校操场',category:'school',lat:35.6772,lng:139.7415,minZoom:15,parent:'hibiya_high_school',aliases:['日比谷高校操场','操场'],area:'日比谷高校',description:'体育课、跑步、热身与校内体育活动使用的室外运动区域。',uses:['体育课','体能训练','体育大会'],worldbook:['校内操场']},
    {id:'hibiya_library',name:'日比谷高校图书馆 / 自习空间',category:'school',lat:35.6769,lng:139.7430,minZoom:16,parent:'hibiya_high_school',aliases:['日比谷高校图书馆','图书馆','自习空间'],area:'日比谷高校',description:'适合自习、复习和查资料的安静校园空间。',uses:['自习','复习','学习交流'],worldbook:['图书馆','自习空间']},

    {id:'nagatacho_station',name:'永田町站',category:'transport',lat:35.6783,lng:139.7403,minZoom:11,aliases:['永田町站','永田町'],area:'永田町',description:'日比谷高校周边最重要的地铁交通锚点之一。',uses:['上下学','换乘','前往东京各区'],worldbook:['永田町站','通勤场景']},
    {id:'akasaka_mitsuke_station',name:'赤坂见附站',category:'transport',lat:35.6768,lng:139.7370,minZoom:11,aliases:['赤坂见附站','赤坂见附'],area:'赤坂',description:'连接永田町与赤坂商业区的重要交通节点。',uses:['换乘','放学后活动','餐饮'],worldbook:['赤坂见附站']},
    {id:'akasaka_area',name:'赤坂商业街区',category:'daily',lat:35.6728,lng:139.7368,minZoom:12,aliases:['赤坂商业街区','赤坂'],area:'赤坂',description:'餐饮和商业选择较多的都心街区，适合同学聚餐和放学后短活动。',uses:['吃饭','咖啡','同学聚餐'],worldbook:['赤坂商业街区']},
    {id:'hie_shrine',name:'日枝神社',category:'shrine',lat:35.6746,lng:139.7398,minZoom:11,aliases:['日枝神社'],area:'赤坂',description:'东京中心的重要现实神社之一，可用于新年参拜、散步和季节活动。',uses:['新年参拜','散步','季节活动'],worldbook:['日枝神社']},
    {id:'garden_terrace_kioicho',name:'东京Garden Terrace纪尾井町',category:'shopping',lat:35.6798,lng:139.7367,minZoom:11,aliases:['东京Garden Terrace纪尾井町','Garden Terrace纪尾井町','纪尾井町'],area:'纪尾井町',description:'大型商业与办公综合区域，适合咖啡、吃饭、等人和周末闲逛。',uses:['咖啡','吃饭','等人','逛街'],worldbook:['东京Garden Terrace纪尾井町','纪尾井町']},
    {id:'diet_building',name:'国会议事堂',category:'landmark',lat:35.6759,lng:139.7457,minZoom:11,aliases:['国会议事堂','国会议事堂周边'],area:'永田町',description:'东京中心政治行政区域的代表性现实地标，更多承担城市背景与散步锚点。',uses:['城市景观','散步','通学背景'],worldbook:['国会议事堂周边']},
    {id:'national_diet_library',name:'国立国会图书馆',category:'school',lat:35.6784,lng:139.7442,minZoom:12,aliases:['国立国会图书馆'],area:'永田町',description:'需要正式查阅资料时使用的现实研究型图书馆，不是普通放学聊天地点。',uses:['查资料','研究'],worldbook:['国立国会图书馆']},
    {id:'imperial_outer_garden',name:'皇居外苑',category:'leisure',lat:35.6781,lng:139.7580,minZoom:11,aliases:['皇居外苑'],area:'皇居周边',description:'东京中心开阔的公共空间，适合散步、慢节奏交流和跑步。',uses:['散步','跑步','城市景观'],worldbook:['皇居外苑']},
    {id:'chidorigafuchi',name:'千鸟渊',category:'leisure',lat:35.6914,lng:139.7497,minZoom:11,aliases:['千鸟渊'],area:'千代田区',description:'皇居西北侧著名水岸与春季赏樱地点。季节描写必须服从现实日期。',uses:['散步','赏樱','周末活动'],worldbook:['季节','春季']},

    {id:'hibiya_park',name:'日比谷公园',category:'leisure',lat:35.6737,lng:139.7563,minZoom:10,aliases:['日比谷公园'],area:'日比谷',description:'东京中心大型城市公园，比“秘密天台”更自然的公共交流地点。',uses:['散步','聊天','周末见面','活动'],worldbook:['日比谷公园']},
    {id:'midtown_hibiya',name:'东京Midtown日比谷',category:'shopping',lat:35.6741,lng:139.7597,minZoom:10,aliases:['东京Midtown日比谷','Midtown日比谷'],area:'日比谷',description:'大型商业设施，可用于电影、餐饮、商店和较正式的放学后或周末活动。',uses:['电影','餐饮','购物','咖啡'],worldbook:['东京Midtown日比谷']},
    {id:'hibiya_station',name:'日比谷站',category:'transport',lat:35.6745,lng:139.7597,minZoom:11,aliases:['日比谷站'],area:'日比谷',description:'连接日比谷、有乐町、银座及其他东京区域的交通节点。',uses:['地铁','换乘'],worldbook:['日比谷站']},
    {id:'yurakucho_station',name:'有乐町站',category:'transport',lat:35.6751,lng:139.7633,minZoom:10,aliases:['有乐町站'],area:'有乐町',description:'JR与城市交通节点，适合集合、分别、购物和看电影。',uses:['集合','换乘','周末见面'],worldbook:['有乐町站']},
    {id:'yurakucho_area',name:'有乐町商业区',category:'daily',lat:35.6744,lng:139.7625,minZoom:12,aliases:['有乐町商业区','有乐町'],area:'有乐町',description:'学生也能自然使用的商业区域，有餐饮、电影、书店和普通购物。',uses:['吃饭','电影','书店','聚会'],worldbook:['有乐町商业区']},
    {id:'ginza_area',name:'银座',category:'shopping',lat:35.6717,lng:139.7650,minZoom:10,aliases:['银座','银座街区'],area:'银座',description:'高知名度商业区。高中生来这里并不异常，但消费选择应符合人物经济条件。',uses:['买礼物','逛街','咖啡','约会'],worldbook:['银座街区']},
    {id:'ginza_six',name:'GINZA SIX',category:'shopping',lat:35.6697,lng:139.7649,minZoom:12,aliases:['GINZA SIX','银座Six'],area:'银座',description:'银座大型商业设施，可作为特定购物、家庭外出或较正式约会的目的地。',uses:['购物','餐饮','礼物'],worldbook:['银座街区']},

    {id:'tokyo_station',name:'东京站',category:'transport',lat:35.6812,lng:139.7671,minZoom:10,aliases:['东京站'],area:'丸之内',description:'东京重要交通节点。远距离比赛、远征和新干线出行时可作为集合点。',uses:['JR','新干线','远征集合'],worldbook:['东京站']},
    {id:'marunouchi',name:'丸之内',category:'shopping',lat:35.6810,lng:139.7632,minZoom:11,aliases:['丸之内'],area:'丸之内',description:'东京站西侧办公与商业区域，适合城市散步、较正式聚餐和冬季灯饰场景。',uses:['散步','聚餐','城市景观'],worldbook:['丸之内']},
    {id:'tokyo_dome_city',name:'东京巨蛋城',category:'entertainment',lat:35.7056,lng:139.7519,minZoom:10,aliases:['东京巨蛋城','Tokyo Dome City'],area:'文京区',description:'大型娱乐与商业区域，适合周末同学活动、娱乐和餐饮。',uses:['娱乐','餐饮','周末活动'],worldbook:['东京校外活动']},

    {id:'shinjuku_station',name:'新宿站',category:'transport',lat:35.6909,lng:139.7003,minZoom:10,aliases:['新宿站','新宿'],area:'新宿',description:'东京大型换乘枢纽，人流非常大，适合周末集合与前往商业设施。',uses:['换乘','集合','购物'],worldbook:['新宿站']},
    {id:'shinjuku_south',name:'新宿南口商业区',category:'shopping',lat:35.6880,lng:139.7020,minZoom:12,aliases:['新宿南口','新宿商业区'],area:'新宿',description:'购物、餐饮、电影和体育用品采购都较自然的学生周末活动区域。',uses:['购物','餐饮','电影','体育用品'],worldbook:['新宿商业区']},
    {id:'shibuya_station',name:'涩谷站',category:'transport',lat:35.6580,lng:139.7016,minZoom:10,aliases:['涩谷站','涩谷'],area:'涩谷',description:'年轻人聚集的大型交通与商业节点，适合周末见面、购物和娱乐。',uses:['集合','购物','娱乐','餐饮'],worldbook:['涩谷站']},
    {id:'shibuya_parco',name:'涩谷PARCO',category:'shopping',lat:35.6620,lng:139.6986,minZoom:12,aliases:['涩谷PARCO','PARCO'],area:'涩谷',description:'涩谷代表性商业娱乐设施之一，适合服饰、游戏与朋友活动。',uses:['购物','游戏娱乐','餐饮'],worldbook:['涩谷商业区']},
    {id:'harajuku_takeshita',name:'竹下通',category:'shopping',lat:35.6714,lng:139.7030,minZoom:11,aliases:['竹下通','原宿'],area:'原宿',description:'原宿年轻人商业街区，可用于服饰、甜品和轻松周末活动。',uses:['逛街','甜品','朋友活动'],worldbook:['东京校外活动']},
    {id:'meiji_jingu',name:'明治神宫',category:'shrine',lat:35.6764,lng:139.6993,minZoom:10,aliases:['明治神宫'],area:'原宿 / 代代木',description:'东京重要神社之一，可作为新年参拜和大型季节活动地点。',uses:['新年参拜','散步','季节活动'],worldbook:['新年参拜']},
    {id:'yoyogi_park',name:'代代木公园',category:'leisure',lat:35.6717,lng:139.6949,minZoom:10,aliases:['代代木公园'],area:'代代木',description:'大型城市公园，适合周末散步、运动和朋友活动。',uses:['散步','运动','周末活动'],worldbook:['东京校外活动']},

    {id:'ikebukuro_station',name:'池袋站',category:'transport',lat:35.7295,lng:139.7109,minZoom:10,aliases:['池袋站','池袋'],area:'池袋',description:'大型交通与商业节点，适合购物、娱乐、书店和朋友见面。',uses:['换乘','购物','娱乐'],worldbook:['池袋站']},
    {id:'sunshine_city',name:'Sunshine City',category:'entertainment',lat:35.7291,lng:139.7196,minZoom:11,aliases:['Sunshine City','阳光城'],area:'池袋',description:'池袋大型商业娱乐综合设施，可用于购物、餐饮和周末活动。',uses:['购物','娱乐','餐饮'],worldbook:['池袋']},
    {id:'ueno_park',name:'上野公园',category:'leisure',lat:35.7148,lng:139.7730,minZoom:10,aliases:['上野公园'],area:'上野',description:'大型公共公园与文化区域，适合周末活动、散步和春季赏樱。',uses:['散步','文化设施','赏樱'],worldbook:['季节','东京校外活动']},
    {id:'sensoji',name:'浅草寺',category:'shrine',lat:35.7148,lng:139.7967,minZoom:10,aliases:['浅草寺','浅草'],area:'浅草',description:'东京知名寺院和传统街区核心，可用于新年、祭典与周末游览。',uses:['参拜','祭典','游览'],worldbook:['季节活动']},
    {id:'tokyo_skytree',name:'东京晴空塔',category:'landmark',lat:35.7101,lng:139.8107,minZoom:10,aliases:['东京晴空塔','Skytree'],area:'墨田区',description:'东京大型地标与商业观景区域，适合周末远一点的城市活动。',uses:['观景','购物','餐饮'],worldbook:['东京校外活动']},

    {id:'tokyo_tower',name:'东京塔',category:'landmark',lat:35.6586,lng:139.7454,minZoom:10,aliases:['东京塔'],area:'港区',description:'东京代表性地标，可作为城市散步、观景或特定约会目的地。',uses:['观景','城市散步','约会'],worldbook:['东京校外活动']},
    {id:'shiba_park',name:'芝公园',category:'leisure',lat:35.6555,lng:139.7478,minZoom:11,aliases:['芝公园'],area:'港区',description:'东京塔周边的大型公共绿地，适合散步与慢节奏交流。',uses:['散步','城市景观'],worldbook:['东京校外活动']},
    {id:'roppongi_hills',name:'六本木Hills',category:'shopping',lat:35.6605,lng:139.7292,minZoom:10,aliases:['六本木Hills','六本木之丘'],area:'六本木',description:'大型商业文化综合区，适合电影、展览、购物与较正式外出。',uses:['电影','展览','购物','餐饮'],worldbook:['东京校外活动']},
    {id:'tokyo_midtown_roppongi',name:'东京Midtown六本木',category:'shopping',lat:35.6657,lng:139.7310,minZoom:11,aliases:['东京Midtown六本木','六本木Midtown'],area:'六本木',description:'六本木商业与公共空间综合区域。',uses:['餐饮','购物','散步'],worldbook:['东京校外活动']},
    {id:'nakameguro',name:'中目黑 / 目黑川',category:'leisure',lat:35.6440,lng:139.6994,minZoom:10,aliases:['中目黑','目黑川'],area:'目黑区',description:'沿河街区与春季赏樱知名区域。樱花状态必须跟随现实日期。',uses:['散步','咖啡','赏樱'],worldbook:['季节','春季']},
    {id:'kichijoji_station',name:'吉祥寺站',category:'transport',lat:35.7032,lng:139.5798,minZoom:10,aliases:['吉祥寺站','吉祥寺'],area:'武藏野市',description:'东京西部受学生和年轻人欢迎的商业交通节点。',uses:['购物','餐饮','周末活动'],worldbook:['东京校外活动']},
    {id:'inokashira_park',name:'井之头恩赐公园',category:'leisure',lat:35.7007,lng:139.5753,minZoom:10,aliases:['井之头公园','井之头恩赐公园'],area:'吉祥寺',description:'吉祥寺附近大型公园，适合周末散步和较长时间的朋友活动。',uses:['散步','周末活动'],worldbook:['东京校外活动']},

    {id:'odaiba_seaside',name:'台场海滨公园',category:'leisure',lat:35.6297,lng:139.7755,minZoom:10,aliases:['台场海滨公园','台场'],area:'台场',description:'东京湾岸公共空间，可用于周末远行、夜景与大型活动。',uses:['散步','夜景','周末活动'],worldbook:['东京校外活动']},
    {id:'toyosu_gururi',name:'丰洲湾岸区域',category:'leisure',lat:35.6495,lng:139.7926,minZoom:11,aliases:['丰洲','丰洲湾岸'],area:'丰洲',description:'湾岸开阔公共空间和商业区域，适合散步、活动与城市夜景。',uses:['散步','活动','夜景'],worldbook:['东京校外活动']},

    {id:'tokyo_metropolitan_gym',name:'东京体育馆',category:'basketball',lat:35.6797,lng:139.7122,minZoom:10,aliases:['东京体育馆'],area:'千驮谷',description:'大型现实体育设施，可作为正式赛事或大型体育活动场馆候选。具体赛事仍以当期赛程为准。',uses:['正式比赛','大型体育活动'],worldbook:['东京各正式比赛场馆']},
    {id:'yoyogi_national_gym',name:'国立代代木竞技场',category:'basketball',lat:35.6677,lng:139.7003,minZoom:10,aliases:['国立代代木竞技场','代代木第一体育馆'],area:'原宿 / 代代木',description:'大型现实体育场馆。是否承办高中赛事以实际赛事安排为准。',uses:['大型比赛','体育活动'],worldbook:['东京各正式比赛场馆']},
    {id:'komazawa_gym',name:'驹泽奥林匹克公园体育馆',category:'basketball',lat:35.6247,lng:139.6603,minZoom:10,aliases:['驹泽体育馆','驹泽奥林匹克公园体育馆'],area:'世田谷区',description:'东京都内重要公共体育设施之一，可用于篮球赛事或训练活动。',uses:['正式比赛','体育活动'],worldbook:['东京各正式比赛场馆']},
    {id:'ota_city_gym',name:'大田区综合体育馆',category:'basketball',lat:35.5604,lng:139.7256,minZoom:10,aliases:['大田区综合体育馆'],area:'大田区',description:'大型公共体育馆，可作为东京高中篮球正式赛事场馆候选。',uses:['正式比赛','体育活动'],worldbook:['东京各正式比赛场馆']},
    {id:'ariake_arena',name:'有明Arena',category:'basketball',lat:35.6431,lng:139.7947,minZoom:10,aliases:['有明Arena','有明体育馆'],area:'有明',description:'东京湾岸大型室内体育场馆，更多用于大型赛事和活动。',uses:['大型赛事','活动'],worldbook:['东京各正式比赛场馆']},
    {id:'musashino_forest',name:'武藏野之森综合体育广场',category:'basketball',lat:35.6642,lng:139.5253,minZoom:10,aliases:['武藏野之森综合体育广场'],area:'调布市',description:'东京西部大型综合体育设施，可作为正式赛事或远征型比赛地点。',uses:['正式比赛','体育活动'],worldbook:['东京各正式比赛场馆']},
    {id:'tokyo_budokan',name:'东京武道馆',category:'basketball',lat:35.7656,lng:139.8253,minZoom:10,aliases:['东京武道馆'],area:'足立区',description:'东京都公共体育设施。具体是否使用篮球项目与赛事安排以当期赛程为准。',uses:['体育赛事'],worldbook:['东京各正式比赛场馆']},

    {id:'hachioji_high',name:'八王子学園八王子高等学校',category:'basketball',lat:35.6578,lng:139.3108,minZoom:10,aliases:['八王子学園八王子','八王子高校'],area:'八王子市',description:'现实高中篮球强校之一。练习赛或正式交手时使用其现实校园与体育馆基础。',uses:['练习赛','正式比赛','外校交流'],worldbook:['外校体育馆','八王子学園八王子']},
    {id:'kokugakuin_kugayama',name:'國學院大學久我山高等学校',category:'basketball',lat:35.6868,lng:139.5990,minZoom:10,aliases:['國學院大學久我山','久我山高校'],area:'杉并区',description:'现实东京高中篮球强校之一，可用于练习赛与正式赛事。',uses:['练习赛','正式比赛'],worldbook:['外校体育馆','國學院大學久我山']},
    {id:'teikyo_high',name:'帝京高等学校',category:'basketball',lat:35.7587,lng:139.7214,minZoom:10,aliases:['帝京高等学校','帝京高校'],area:'板桥区',description:'现实高中，可作为篮球练习赛或赛事对手学校地点。',uses:['练习赛','正式比赛'],worldbook:['外校体育馆','帝京']},
    {id:'jissen_gakuen',name:'実践学園高等学校',category:'basketball',lat:35.6972,lng:139.6687,minZoom:10,aliases:['実践学園高等学校','实践学园'],area:'中野区',description:'现实东京高中篮球强校之一，可用于练习赛与正式赛事。',uses:['练习赛','正式比赛'],worldbook:['外校体育馆','実践学園']},

    {id:'sumida_park',name:'隅田公园',category:'event',lat:35.7122,lng:139.8030,minZoom:10,aliases:['隅田公园','隅田川'],area:'浅草 / 墨田',description:'隅田川沿岸公共空间，可作为花火大会与夏季大型活动相关区域。具体活动日期必须由现实日历/世界书确定。',uses:['花火大会','夏季活动','散步'],worldbook:['烟火大会','夏季活动']},
    {id:'jingu_gaien',name:'明治神宫外苑',category:'event',lat:35.6774,lng:139.7174,minZoom:10,aliases:['明治神宫外苑','神宫外苑'],area:'新宿 / 港区交界',description:'大型体育与季节活动区域，可作为神宫外苑花火等夏季活动地点。',uses:['花火大会','体育活动','散步'],worldbook:['烟火大会','夏季活动']},
    {id:'asakusa_event_area',name:'浅草祭典区域',category:'event',lat:35.7136,lng:139.7960,minZoom:12,aliases:['浅草祭典区域','浅草祭'],area:'浅草',description:'以浅草寺周边为核心的传统节庆活动区域。只在对应节庆日期激活剧情意义。',uses:['夏日祭','传统节庆'],worldbook:['夏日祭','季节活动']},
    {id:'marunouchi_illumination',name:'丸之内冬季灯饰区域',category:'event',lat:35.6800,lng:139.7622,minZoom:12,aliases:['丸之内灯饰','丸之内冬季灯饰'],area:'丸之内',description:'冬季城市灯饰活动锚点。只有在实际举办时段才应作为季节活动使用。',uses:['冬季灯饰','散步'],worldbook:['冬季','季节活动']},
]);

let MAP_LOCATION_BY_ID = new Map(MAP_LOCATIONS.map(item => [item.id, item]));
const MAP_HEROINE_HOME_IDS = Object.freeze({
    '藤原千夏': 'fujiwara_home',
    '白石澪': 'shiraishi_mio_home',
    '橘葵': 'tachibana_aoi_home',
    '三浦夏帆': 'miura_kaho_home',
    '御影玲奈': 'mikage_reina_home',
});

async function loadExternalMapLocations() {
    if (!EXT_BASE_URL || typeof fetch !== 'function') return false;
    try {
        const response = await fetch(`${EXT_BASE_URL}locations.json?v=3.10.1`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const raw = await response.json();
        if (!Array.isArray(raw) || raw.length < 10) throw new Error('locations.json 不是有效地点数组');
        const ids = new Set();
        const validCategories = new Set(Object.keys(MAP_CATEGORY_META));
        const clean = raw.filter(item => {
            const id = String(item?.id || '').trim();
            const name = String(item?.name || '').trim();
            const lat = Number(item?.lat);
            const lng = Number(item?.lng);
            const category = String(item?.category || '').trim();
            if (!id || !name || ids.has(id) || !Number.isFinite(lat) || !Number.isFinite(lng) || !validCategories.has(category)) return false;
            ids.add(id);
            return true;
        }).map(item => ({...item, lat:Number(item.lat), lng:Number(item.lng)}));
        if (clean.length < 10) throw new Error('locations.json 有效地点过少');
        MAP_LOCATIONS = Object.freeze(clean);
        MAP_LOCATION_BY_ID = new Map(MAP_LOCATIONS.map(item => [item.id, item]));
        console.info(`[${EXT}] external map database loaded: ${MAP_LOCATIONS.length} locations`);
        return true;
    } catch (error) {
        console.warn(`[${EXT}] locations.json load failed; using built-in fallback`, error);
        return false;
    }
}

const GALLERY_REPO = {
    owner: 'Hygge05',
    repo: 'hibiya-rp-assets',
    branch: 'main',
    folder: 'characters',
};

const GALLERY_CDN_BASE =
    `https://cdn.jsdelivr.net/gh/${GALLERY_REPO.owner}/${GALLERY_REPO.repo}@${GALLERY_REPO.branch}/${GALLERY_REPO.folder}/`;

const GALLERY_RAW_BASE =
    `https://raw.githubusercontent.com/${GALLERY_REPO.owner}/${GALLERY_REPO.repo}/${GALLERY_REPO.branch}/${GALLERY_REPO.folder}/`;

const galleryFolderCache = new Map();

// v3.8.1：移动端图库稳定性修复。
// 1) 实际图片优先走 raw.githubusercontent.com，避免 jsDelivr @main 分支缓存继续返回旧封面。
// 2) 整个 characters 目录只做一次 GitHub tree 索引请求，不再每打开一个人物就请求一次 Contents API。
// 3) GitHub API 不可用/移动网络共享 IP 触发限额时，回退到本地持久化索引，再回退到随插件附带的当前图库快照。
// 4) 因此 API 故障不再直接显示“图库读取失败”；最多暂时看不到刚刚新增、尚未同步到本地索引的新文件。
let galleryCoverIndexCache = null;
let galleryCoverIndexFetchedAt = 0;
const GALLERY_COVER_CACHE_TTL = 60000;

let galleryRepoTreeCache = null;
let galleryRepoTreeFetchedAt = 0;
let galleryRepoTreePromise = null;
let galleryGithubApiCooldownUntil = 0;
const GALLERY_TREE_CACHE_TTL = 60000;
const GALLERY_API_FAILURE_COOLDOWN = 5 * 60 * 1000;
const GALLERY_TREE_STORAGE_KEY = 'hibiya_gallery_tree_v381';

const GALLERY_FALLBACK_COVERS = Object.freeze(["ando_takuma.png","chen_yuzhe.png","fujiwara_chika.png","kamiya_daichi.png","kurokawa_takeru.png","kuze_keisuke.png","mikage_reina.png","miura_kaho.png","naruse_reiji.png","saeki_yuma.png","sakakibara_reo.png","segawa_naoya.png","shinohara_keigo.png","shiraishi_mio.png","shirakawa_soichiro.png","tachibana_aoi.png","tadokoro_shuhei.png"]);
const GALLERY_FALLBACK_ALBUMS = Object.freeze({"chen_yuzhe":["陈予哲 冬训服.png"],"fujiwara_chika":["千夏 依恋.png","千夏 冬装 车站.png","千夏 冬装街道.png","千夏 冬装酒红裙.png","千夏 加油.png","千夏 吃醋.png","千夏 吹头发.png","千夏 夏日居家.png","千夏 夏日祭.png","千夏 失落.png","千夏 家居 沙发.png","千夏 房间里哭.png","千夏 新年参拜.png","千夏 校园祭.png","千夏 比基尼.png","千夏 泳装.png","千夏 深夜喝水.png","千夏 烘焙.png","千夏 茶道部.png","千夏 蹲哭.png","千夏 运动服.png","千夏 递饮料.png","千夏 黏人.png","千夏卧室开门.png","千夏逛街.png"],"mikage_reina":["mikage_reina.png","玲奈 下午茶.png","玲奈 冬日街景.png","玲奈 夏日祭.png","玲奈 教室看书.png","玲奈 新年祭拜.png","玲奈 流泪.png","玲奈 烟火大会.png","玲奈 美术馆.png","玲奈 落地窗前.png","玲奈 街景.png","玲奈 钢琴.png","玲奈 银座.png","玲奈 高级.png"],"miura_kaho":["千夏 依依不舍.png","真帆 书店.png","真帆 依恋.png","真帆 冬天居家.png","真帆 冬季约会.png","真帆 冬季训练准备.png","真帆 冬季训练后.png","真帆 冬季运动.png","真帆 吃醋.png","真帆 哭泣.png","真帆 夏天居家.png","真帆 夏季私服约会.png","真帆 夏日祭.png","真帆 夏日约会.png","真帆 夏日训练准备.png","真帆 失利之后的失落.png","真帆 新年祭拜.png","真帆 春季私服约会.png","真帆 比基尼.png","真帆 泳装1.png","真帆 海边私会.png","真帆 田径比赛服.png","真帆 训练完居家.png","真帆 运动装.png","真帆 雨季 .png","真帆 骑自行车.png"],"shiraishi_mio":["shiraishi_mio.png","澪 主动告白.png","澪 依依不舍.png","澪 冬季私服一起回家.png","澪 冬季等放学.png","澪 吃醋 勉强笑.png","澪 咖啡厅.png","澪 哭.png","澪 比基尼.png","澪 泳装.png","澪 给主角送圣诞礼物.png","澪 跟主角一起去拍照.png","澪 过生日.png","澪 雨季.png","白石澪 主动来找主角.png","白石澪 书店.png","白石澪 夏日祭.png","白石澪 安慰比赛失利的主角.png","白石澪 家庭烘焙.png","白石澪 新年祭拜.png","白石澪 靠在主角身上.png"],"tachibana_aoi":["tachibana_aoi.png","橘葵 依依不舍.png","橘葵 依赖.png","橘葵 写作业.png","橘葵 冬季 等主角坐车.png","橘葵 冬季灯光展.png","橘葵 刚起床.png","橘葵 吃醋.png","橘葵 吹头发.png","橘葵 咖啡厅.png","橘葵 坐哭.png","橘葵 夏日祭.png","橘葵 夏日祭2.png","橘葵 失落.png","橘葵 害羞.png","橘葵 家居做饭.png","橘葵 居家玩游戏.png","橘葵 帮主角检查伤势.png","橘葵 新年参拜.png","橘葵 校园.png","橘葵 比赛赢了的开心.png","橘葵 泳装1.png","橘葵 泳装2.png","橘葵 给主角看成绩单.png","橘葵 蹲着哭.png","橘葵 运动服.png","葵 比基尼.png"]});

const STATUS_TEMPLATE = "<div class=\"stx-wrap\">\n\n  \n  <div class=\"stx-top\">\n    <div class=\"stx-time-row\">\n      <div class=\"stx-date\" id=\"世界状态-date\" data-st-field=\"世界状态.date\" data-st-default=\"--\">--</div>\n      <div class=\"stx-week\" id=\"世界状态-weekday\" data-st-field=\"世界状态.weekday\" data-st-default=\"--\">--</div>\n      <div class=\"stx-clock\" id=\"世界状态-time\" data-st-field=\"世界状态.time\" data-st-default=\"--\">--</div>\n    </div>\n    <div class=\"stx-place\">\n      <span class=\"stx-place-k\">地点</span>\n      <span class=\"stx-place-v\" id=\"世界状态-location\" data-st-field=\"世界状态.location\" data-st-default=\"--\">--</span>\n    </div>\n    <div class=\"stx-scene\" id=\"世界状态-current_scene\" data-st-field=\"世界状态.current_scene\" data-st-default=\"--\">--</div>\n  </div>\n\n  \n  <div class=\"stx-block\">\n    <div class=\"stx-block-title\"><span class=\"stx-dot\"></span>陈予哲当前状态</div>\n    <div class=\"stx-body\">\n      <div class=\"stx-grid\">\n        <div class=\"stx-cell\">\n          <div class=\"stx-k\">身体状态</div>\n          <div class=\"stx-v\" id=\"陈予哲当前状态-physical_condition\" data-st-field=\"陈予哲当前状态.physical_condition\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-cell\">\n          <div class=\"stx-k\">疲劳</div>\n          <div class=\"stx-v\" id=\"陈予哲当前状态-fatigue\" data-st-field=\"陈予哲当前状态.fatigue\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-cell\">\n          <div class=\"stx-k\">伤病</div>\n          <div class=\"stx-v\" id=\"陈予哲当前状态-injury\" data-st-field=\"陈予哲当前状态.injury\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-cell\">\n          <div class=\"stx-k\">篮球部身份</div>\n          <div class=\"stx-v\" id=\"陈予哲当前状态-basketball_status\" data-st-field=\"陈予哲当前状态.basketball_status\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n    </div>\n  </div>\n\n  \n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">藤原千夏</span>\n      <span class=\"stx-stage\" id=\"藤原千夏关系-relationship_stage\" data-st-field=\"藤原千夏关系.relationship_stage\" data-st-default=\"--\">--</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-metrics\">\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">亲近度</div>\n          <div class=\"stx-metric-v\" id=\"藤原千夏关系-closeness\" data-st-field=\"藤原千夏关系.closeness\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">信任度</div>\n          <div class=\"stx-metric-v\" id=\"藤原千夏关系-trust\" data-st-field=\"藤原千夏关系.trust\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">恋爱情感</div>\n          <div class=\"stx-metric-v\" id=\"藤原千夏关系-romance\" data-st-field=\"藤原千夏关系.romance\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">当前称呼</span>\n        <span class=\"stx-row-v\" id=\"藤原千夏关系-address_to_player\" data-st-field=\"藤原千夏关系.address_to_player\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">LINE</span>\n        <span class=\"stx-row-v\" id=\"藤原千夏关系-line_exchanged\" data-st-field=\"藤原千夏关系.line_exchanged\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-note\" id=\"藤原千夏关系-relationship_notes\" data-st-field=\"藤原千夏关系.relationship_notes\" data-st-default=\"--\">--</div>\n    </div>\n  </details>\n\n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">白石澪</span>\n      <span class=\"stx-stage\" id=\"白石澪关系-relationship_stage\" data-st-field=\"白石澪关系.relationship_stage\" data-st-default=\"--\">--</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-metrics\">\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">亲近度</div>\n          <div class=\"stx-metric-v\" id=\"白石澪关系-closeness\" data-st-field=\"白石澪关系.closeness\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">信任度</div>\n          <div class=\"stx-metric-v\" id=\"白石澪关系-trust\" data-st-field=\"白石澪关系.trust\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">恋爱情感</div>\n          <div class=\"stx-metric-v\" id=\"白石澪关系-romance\" data-st-field=\"白石澪关系.romance\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">当前称呼</span>\n        <span class=\"stx-row-v\" id=\"白石澪关系-address_to_player\" data-st-field=\"白石澪关系.address_to_player\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">LINE</span>\n        <span class=\"stx-row-v\" id=\"白石澪关系-line_exchanged\" data-st-field=\"白石澪关系.line_exchanged\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-note\" id=\"白石澪关系-relationship_notes\" data-st-field=\"白石澪关系.relationship_notes\" data-st-default=\"--\">--</div>\n    </div>\n  </details>\n\n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">橘葵</span>\n      <span class=\"stx-stage\" id=\"橘葵关系-relationship_stage\" data-st-field=\"橘葵关系.relationship_stage\" data-st-default=\"--\">--</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-metrics\">\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">亲近度</div>\n          <div class=\"stx-metric-v\" id=\"橘葵关系-closeness\" data-st-field=\"橘葵关系.closeness\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">信任度</div>\n          <div class=\"stx-metric-v\" id=\"橘葵关系-trust\" data-st-field=\"橘葵关系.trust\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">恋爱情感</div>\n          <div class=\"stx-metric-v\" id=\"橘葵关系-romance\" data-st-field=\"橘葵关系.romance\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">当前称呼</span>\n        <span class=\"stx-row-v\" id=\"橘葵关系-address_to_player\" data-st-field=\"橘葵关系.address_to_player\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">LINE</span>\n        <span class=\"stx-row-v\" id=\"橘葵关系-line_exchanged\" data-st-field=\"橘葵关系.line_exchanged\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-note\" id=\"橘葵关系-relationship_notes\" data-st-field=\"橘葵关系.relationship_notes\" data-st-default=\"--\">--</div>\n    </div>\n  </details>\n\n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">三浦夏帆</span>\n      <span class=\"stx-stage\" id=\"三浦夏帆关系-relationship_stage\" data-st-field=\"三浦夏帆关系.relationship_stage\" data-st-default=\"--\">--</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-metrics\">\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">亲近度</div>\n          <div class=\"stx-metric-v\" id=\"三浦夏帆关系-closeness\" data-st-field=\"三浦夏帆关系.closeness\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">信任度</div>\n          <div class=\"stx-metric-v\" id=\"三浦夏帆关系-trust\" data-st-field=\"三浦夏帆关系.trust\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">恋爱情感</div>\n          <div class=\"stx-metric-v\" id=\"三浦夏帆关系-romance\" data-st-field=\"三浦夏帆关系.romance\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">当前称呼</span>\n        <span class=\"stx-row-v\" id=\"三浦夏帆关系-address_to_player\" data-st-field=\"三浦夏帆关系.address_to_player\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">LINE</span>\n        <span class=\"stx-row-v\" id=\"三浦夏帆关系-line_exchanged\" data-st-field=\"三浦夏帆关系.line_exchanged\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-note\" id=\"三浦夏帆关系-relationship_notes\" data-st-field=\"三浦夏帆关系.relationship_notes\" data-st-default=\"--\">--</div>\n    </div>\n  </details>\n\n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">御影玲奈</span>\n      <span class=\"stx-stage\" id=\"御影玲奈关系-relationship_stage\" data-st-field=\"御影玲奈关系.relationship_stage\" data-st-default=\"--\">--</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-metrics\">\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">亲近度</div>\n          <div class=\"stx-metric-v\" id=\"御影玲奈关系-closeness\" data-st-field=\"御影玲奈关系.closeness\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">信任度</div>\n          <div class=\"stx-metric-v\" id=\"御影玲奈关系-trust\" data-st-field=\"御影玲奈关系.trust\" data-st-default=\"--\">--</div>\n        </div>\n        <div class=\"stx-metric\">\n          <div class=\"stx-metric-k\">恋爱情感</div>\n          <div class=\"stx-metric-v\" id=\"御影玲奈关系-romance\" data-st-field=\"御影玲奈关系.romance\" data-st-default=\"--\">--</div>\n        </div>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">当前称呼</span>\n        <span class=\"stx-row-v\" id=\"御影玲奈关系-address_to_player\" data-st-field=\"御影玲奈关系.address_to_player\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-row\">\n        <span class=\"stx-row-k\">LINE</span>\n        <span class=\"stx-row-v\" id=\"御影玲奈关系-line_exchanged\" data-st-field=\"御影玲奈关系.line_exchanged\" data-st-default=\"--\">--</span>\n      </div>\n      <div class=\"stx-note\" id=\"御影玲奈关系-relationship_notes\" data-st-field=\"御影玲奈关系.relationship_notes\" data-st-default=\"--\">--</div>\n    </div>\n  </details>\n\n\n  <!-- ===== 人物图鉴 ===== -->\n  <details class=\"stx-fold\">\n    <summary>\n      <span class=\"stx-name\">人物图鉴</span>\n      <span class=\"stx-stage\">17人资料册</span>\n      <span class=\"stx-arrow\">展开</span>\n    </summary>\n    <div class=\"stx-fold-body\">\n      <div class=\"stx-book-intro\">玩家资料界面。人物基础资料不等同于陈予哲在剧情中已经掌握的信息。</div>\n\n      <details class=\"stx-book-cat\" open>\n        <summary>核心角色</summary>\n        <div class=\"stx-book-grid\">\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/chen_yuzhe.png\" alt=\"陈予哲\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">陈予哲</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级 · 玩家主角</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/chen_yuzhe.png\" alt=\"陈予哲立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">陈予哲</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身份</span><span class=\"stx-row-v\">中国转学生</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">篮球位置</span><span class=\"stx-row-v\">SF</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">187cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/fujiwara_chika.png\" alt=\"藤原千夏\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">藤原千夏</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/fujiwara_chika.png\" alt=\"藤原千夏立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">藤原千夏</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-book-rel\">与陈予哲当前关系：<span data-st-field=\"藤原千夏关系.relationship_stage\" data-st-default=\"陌生\">陌生</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shiraishi_mio.png\" alt=\"白石澪\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">白石澪</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shiraishi_mio.png\" alt=\"白石澪立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">白石澪</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-book-rel\">与陈予哲当前关系：<span data-st-field=\"白石澪关系.relationship_stage\" data-st-default=\"陌生\">陌生</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/tachibana_aoi.png\" alt=\"橘葵\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">橘葵</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/tachibana_aoi.png\" alt=\"橘葵立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">橘葵</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-book-rel\">与陈予哲当前关系：<span data-st-field=\"橘葵关系.relationship_stage\" data-st-default=\"陌生\">陌生</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/miura_kaho.png\" alt=\"三浦夏帆\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">三浦夏帆</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/miura_kaho.png\" alt=\"三浦夏帆立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">三浦夏帆</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-book-rel\">与陈予哲当前关系：<span data-st-field=\"三浦夏帆关系.relationship_stage\" data-st-default=\"陌生\">陌生</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/mikage_reina.png\" alt=\"御影玲奈\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">御影玲奈</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/mikage_reina.png\" alt=\"御影玲奈立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">御影玲奈</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-book-rel\">与陈予哲当前关系：<span data-st-field=\"御影玲奈关系.relationship_stage\" data-st-default=\"陌生\">陌生</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/saeki_yuma.png\" alt=\"佐伯悠真\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">佐伯悠真</div>\n                <div class=\"stx-book-sub\">日比谷高校 · 一年级 · 文学部部长</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/saeki_yuma.png\" alt=\"佐伯悠真立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">佐伯悠真</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身份</span><span class=\"stx-row-v\">同班同学／文学部部长</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">176cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n        </div>\n      </details>\n      <details class=\"stx-book-cat\">\n        <summary>日比谷男子篮球部</summary>\n        <div class=\"stx-book-grid\">\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kamiya_daichi.png\" alt=\"神谷大地\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">神谷大地</div>\n                <div class=\"stx-book-sub\">二年级 · C · 队长</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kamiya_daichi.png\" alt=\"神谷大地立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">神谷大地</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身份</span><span class=\"stx-row-v\">男子篮球部队长</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">C</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">195cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/ando_takuma.png\" alt=\"安藤拓真\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">安藤拓真</div>\n                <div class=\"stx-book-sub\">二年级 · PG</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/ando_takuma.png\" alt=\"安藤拓真立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">安藤拓真</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">PG</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">175cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/tadokoro_shuhei.png\" alt=\"田所修平\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">田所修平</div>\n                <div class=\"stx-book-sub\">二年级 · PF</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/tadokoro_shuhei.png\" alt=\"田所修平立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">田所修平</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">PF</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">182cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/naruse_reiji.png\" alt=\"成濑怜司\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">成濑怜司</div>\n                <div class=\"stx-book-sub\">一年级 · SG</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/naruse_reiji.png\" alt=\"成濑怜司立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">成濑怜司</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">一年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">SG</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">181cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shirakawa_soichiro.png\" alt=\"白川宗一郎\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">白川宗一郎</div>\n                <div class=\"stx-book-sub\">男子篮球部教练 · 68岁</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shirakawa_soichiro.png\" alt=\"白川宗一郎立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">白川宗一郎</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身份</span><span class=\"stx-row-v\">男子篮球部教练</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">东京都立日比谷高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年龄</span><span class=\"stx-row-v\">68岁</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n        </div>\n      </details>\n      <details class=\"stx-book-cat\">\n        <summary>主要篮球对手</summary>\n        <div class=\"stx-book-grid\">\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shinohara_keigo.png\" alt=\"篠原圭吾\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">篠原圭吾</div>\n                <div class=\"stx-book-sub\">八王子学園八王子 · 三年级 · SF</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/shinohara_keigo.png\" alt=\"篠原圭吾立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">篠原圭吾</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">八王子学園八王子高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">三年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">SF</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">193cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/segawa_naoya.png\" alt=\"瀬川直哉\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">瀬川直哉</div>\n                <div class=\"stx-book-sub\">國學院大學久我山 · 二年级 · PG</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/segawa_naoya.png\" alt=\"瀬川直哉立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">瀬川直哉</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">國學院大學久我山高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">PG</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">177cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/sakakibara_reo.png\" alt=\"榊原怜央\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">榊原怜央</div>\n                <div class=\"stx-book-sub\">福岡大学附属大濠 · 三年级 · SG</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/sakakibara_reo.png\" alt=\"榊原怜央立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">榊原怜央</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">福岡大学附属大濠高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">三年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">SG</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">195cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kurokawa_takeru.png\" alt=\"黒川武尊\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">黒川武尊</div>\n                <div class=\"stx-book-sub\">鳥取城北 · 二年级 · C</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kurokawa_takeru.png\" alt=\"黒川武尊立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">黒川武尊</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">鳥取城北高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">C</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">195cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n          <details class=\"stx-book-char\">\n            <summary>\n              <div class=\"stx-book-thumb\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kuze_keisuke.png\" alt=\"久世圭介\"></div>\n              <div class=\"stx-book-list-txt\">\n                <div class=\"stx-book-name\">久世圭介</div>\n                <div class=\"stx-book-sub\">帝京 · 二年级 · C / PF</div>\n              </div>\n            </summary>\n            <div class=\"stx-book-detail\">\n              <div class=\"stx-book-detail-top\">\n                <div class=\"stx-book-art\"><img src=\"https://raw.githubusercontent.com/Hygge05/hibiya-rp-assets/main/characters/kuze_keisuke.png\" alt=\"久世圭介立绘\"></div>\n                <div class=\"stx-book-info\">\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">姓名</span><span class=\"stx-row-v\">久世圭介</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">学校</span><span class=\"stx-row-v\">帝京高等学校</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">年级</span><span class=\"stx-row-v\">二年级</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">位置</span><span class=\"stx-row-v\">C / PF</span></div>\n                  <div class=\"stx-row\"><span class=\"stx-row-k\">身高</span><span class=\"stx-row-v\">193cm</span></div>\n                </div>\n              </div>\n            </div>\n          </details>\n\n        </div>\n      </details>\n\n    </div>\n  </details>\n</div>";

const DEFAULT_STATE = {
    pacing: '标准',
    route: '自动',
    routeStrength: '自然',
    storyFocus: '自动',

    // v2.0 游玩导演参数
    playerAgency: '自然代行',
    agencyDialogueMigrationVersion: 1,
    dialogueDensity: '丰满',
    narrationDensity: '标准',
    npcSpotlight: '正常',

    // 当前持续场景
    sceneGoal: '',
    sceneActive: false,
    sceneClosing: false,
    sceneStartedAt: null,

    // v3.7.5：每个聊天只需完成一次游戏起点基线检查。
    // 新聊天开场强制以 2026-03-28 星期六 15:30 为世界时间；已有推进绝不倒退。
    gameStartBaselineApplied: false,
    gameStartBaselineVersion: 0,

    // v3.8.5：最近一次可信世界状态。只记录MVU正常推进后的事实，
    // 用于旧版“4月8日 07:50 日比谷高校”初始变量意外覆盖最新楼层时恢复。
    lastTrustedWorldState: null,
    timelineGuardVersion: 1,

    // v3.9.0：单轮世界时间事务。这里不保存“当前时间”，只保存生成前快照与结算状态。
    timeEngineEnabled: true,
    timeEngineVersion: TIME_ENGINE_VERSION,
    timePendingTransaction: null,
    timeProcessedEvents: [],
    timeLastResult: null,
    // v3.10.23：短期‘已提交但MVU尚未追上’的权威时钟镜像。只在写回竞态窗口存在，确认MVU追上后自动清除。
    timeCommittedOverride: null,
    // v3.10.8：记录最近一次对AI非权威钟点/离谱marker的纠正，仅用于诊断展示。
    // v3.10.9：正文当前时刻锚点若越权，会进入provisional timeAnomaly；保证可见正文与面板永远同钟。
    timeLastCorrection: null,
    // 兼容旧异常结构；v3.10.9重新启用“正文当前时刻临时同步 + 重生成回滚”。
    timeAnomaly: null,

    // v3.10.1：私人约定待办。只记录已在正文中成立的未来约定，不记录赛事/体育大会/校历等公共日程。
    // 每个事项使用永久唯一todo_id；同一人物可并存多个独立约定。
    todoEngineVersion: TODO_ENGINE_VERSION,
    todoItems: [],
    todoProcessedEvents: [],
    todoMessageSnapshots: {},

    // 只有真正手动锁定的角色才进入relationshipOverrides。
    relationshipOverrides: {},
    // 第一次手动修改前的精确MVU快照。
    relationshipSnapshots: {},

    // v2.1：关系变化历史。每个聊天独立保存在chat metadata中。
    relationshipHistory: [],

    // 上一次已经记录过的五女关系快照，用于比较自然MVU变化。
    relationshipLastSnapshot: {},

    // v2.2：篮球赛果导演目标。只约束最终赛果，不直接改比分。
    basketballOutcomeTarget: null,

    // v2.3：比赛启动/收束状态。
    basketballStartPending: false,
    basketballEnding: false,

    // “比赛编辑”已保存的一次性配置。保存 != 执行。
    basketballPlayPreset: {
        form: '手感正常',
        offense: '自动',
        defense: '自动',
        guaranteed: false,
        savedAt: null,
    },

    // v2.5：扩展侧权威篮球账本。
    // 同一场比赛中所有累计字段禁止因为新楼层MVU覆盖而倒退。
    basketballLedger: null,

    // 已处理的隐藏篮球事件增量签名，防止重复结算。
    basketballProcessedEvents: [],

    // v3.2：赛事日期/时间默认自动维护；只有用户明确选择自定义时才保留人工值。
    tournamentSchedulePreference: {
        dateMode: '自动',
        timeMode: '自动',
    },

    // v3.3：直接终场/自动终场时的最终个人数据策略。
    basketballPostgameStatsMode: '自动生成',
    basketballPostgameCustomStats: {
        player_points: 0,
        player_rebounds: 0,
        player_assists: 0,
        player_steals: 0,
        player_blocks: 0,
        player_turnovers: 0,
        player_fouls: 0,
        player_stamina: 40,
    },

    // 最近一场已结束比赛在现实世界中的余波。
    basketballLastGameImpact: null,

    // v3.4：跨赛事永久保存。
    tournamentHistory: [],
    tournamentCurrentRun: null,

    // v3.5：赛事履历展开状态。
    tournamentHistoryExpandedIds: [],

    // v3.5：赛后个人数据预览，保存确认后才允许提交赛果。
    basketballPostgamePreview: null,

    // v3.6：女主上帝视角 / 单角色控制。
    // protagonist = 陈予哲主角视角；observe = 女主观察视角；control = 女主直接控制视角。
    heroinePerspectiveMode: 'protagonist',
    heroinePerspectiveCharacter: '',
    heroinePerspectiveLastFocus: '',
    // 从女主幕后镜头返回主角时使用。只保存主角公开时间线终点，不保存女主私密信息。
    heroinePerspectiveReturnAnchor: null,

    // v3.7.3：关系自动驾驶 + 导演功能场景连续性交接。单次有效关系行为 + 双向强度 + 行为强度/MVU幅度校准。
    relationshipAutopilotTargetMode: 'auto',
    relationshipAutopilotCharacter: '藤原千夏',
    relationshipAutopilotPositiveIntensity: '明显',
    relationshipAutopilotNegativeIntensity: '明显',
    relationshipAutopilotPending: null,
    relationshipAutopilotLastResult: null,

    // v3.8.0 东京地图。公共地点不需要“解锁”；这里仅记录剧情中明确知道的私人住宅等隐藏地点。
    mapDiscoveredLocations: ['fujiwara_home'],
    mapProcessedDiscoveryEvents: [],
    mapCurrentLocationId: 'fujiwara_home',
    mapPendingTravel: null,
    mapView: { ...MAP_DEFAULT_VIEW },

    // 起点校准结构版本。v4 起禁止在任何已出现助手正文的聊天中重写开场地点/场景。
    gameStartBaselineVersion: 4,
};

const HEROINES = ['藤原千夏', '白石澪', '橘葵', '三浦夏帆', '御影玲奈'];

const ALL_CHARACTERS = [
    '藤原千夏', '白石澪', '橘葵', '三浦夏帆', '御影玲奈', '佐伯悠真',
    '神谷大地', '安藤拓真', '田所修平', '成濑怜司', '白川宗一郎',
    '篠原圭吾', '瀬川直哉', '榊原怜央', '黒川武尊', '久世圭介'
];

const REL_STAGES = [
    '陌生', '认识', '普通同学', '熟悉', '朋友', '亲近朋友',
    '特殊关系', '暧昧', '明确喜欢', '恋爱关系'
];


const CHARACTER_META = {
    '藤原千夏': {
        aliases: ['藤原千夏', '千夏', '藤原'],
        role: '核心角色 · 日比谷高校一年级',
        heroine: true,
    },
    '白石澪': {
        aliases: ['白石澪', '白石', '澪'],
        role: '核心角色 · 日比谷高校一年级',
        heroine: true,
    },
    '橘葵': {
        aliases: ['橘葵', '葵'],
        role: '核心角色 · 日比谷高校一年级',
        heroine: true,
    },
    '三浦夏帆': {
        aliases: ['三浦夏帆', '夏帆', '三浦'],
        role: '核心角色 · 日比谷高校一年级',
        heroine: true,
    },
    '御影玲奈': {
        aliases: ['御影玲奈', '玲奈', '御影'],
        role: '核心角色 · 日比谷高校一年级',
        heroine: true,
    },
    '佐伯悠真': {
        aliases: ['佐伯悠真', '悠真', '佐伯'],
        role: '主要角色',
        heroine: false,
    },
    '神谷大地': {
        aliases: ['神谷大地', '神谷'],
        role: '日比谷男子篮球部 · 队长',
        heroine: false,
    },
    '安藤拓真': {
        aliases: ['安藤拓真', '安藤'],
        role: '日比谷男子篮球部',
        heroine: false,
    },
    '田所修平': {
        aliases: ['田所修平', '田所'],
        role: '日比谷男子篮球部',
        heroine: false,
    },
    '成濑怜司': {
        aliases: ['成濑怜司', '成濑', '怜司'],
        role: '日比谷男子篮球部',
        heroine: false,
    },
    '白川宗一郎': {
        aliases: ['白川宗一郎', '白川'],
        role: '日比谷男子篮球部 · 教练',
        heroine: false,
    },
    '篠原圭吾': {
        aliases: ['篠原圭吾', '篠原'],
        role: '主要篮球对手',
        heroine: false,
    },
    '瀬川直哉': {
        aliases: ['瀬川直哉', '濑川直哉', '瀬川', '濑川'],
        role: '主要篮球对手',
        heroine: false,
    },
    '榊原怜央': {
        aliases: ['榊原怜央', '榊原'],
        role: '主要篮球对手',
        heroine: false,
    },
    '黒川武尊': {
        aliases: ['黒川武尊', '黑川武尊', '黒川', '黑川'],
        role: '主要篮球对手',
        heroine: false,
    },
    '久世圭介': {
        aliases: ['久世圭介', '久世'],
        role: '主要篮球对手',
        heroine: false,
    },
};

const RELATION_STAGE_CONFIG = {
    '陌生': {
        defaults: { closeness: 0, trust: 0, romance: 0 },
        ranges:   { closeness: [0, 9], trust: [0, 9], romance: [0, 4] },
        minimums: { closeness: 0, trust: 0, romance: 0 },
        tone: '关系尚未建立。保持基本礼貌和明确边界，不默认私人熟悉感。'
    },
    '认识': {
        defaults: { closeness: 10, trust: 5, romance: 0 },
        ranges:   { closeness: [5, 24], trust: [0, 19], romance: [0, 9] },
        minimums: { closeness: 5, trust: 0, romance: 0 },
        tone: '已经记得对方并能自然打招呼，但私人了解仍有限。'
    },
    '普通同学': {
        defaults: { closeness: 25, trust: 20, romance: 0 },
        ranges:   { closeness: [15, 39], trust: [10, 34], romance: [0, 14] },
        minimums: { closeness: 15, trust: 10, romance: 0 },
        tone: '日常交流已经自然，可以围绕学校、社团和共同事务聊天，但私人领域仍有距离。'
    },
    '熟悉': {
        defaults: { closeness: 40, trust: 35, romance: 5 },
        ranges:   { closeness: [30, 54], trust: [25, 49], romance: [0, 19] },
        minimums: { closeness: 30, trust: 25, romance: 0 },
        tone: '彼此已经熟悉，说话更放松，能记住习惯和小事，也会自然延长一些对话。'
    },
    '朋友': {
        defaults: { closeness: 55, trust: 50, romance: 10 },
        ranges:   { closeness: [45, 69], trust: [40, 64], romance: [0, 29] },
        minimums: { closeness: 45, trust: 40, romance: 0 },
        tone: '属于真正的朋友。会主动联系、分享日常、互相帮忙，也能进行轻松私人交流。'
    },
    '亲近朋友': {
        defaults: { closeness: 68, trust: 65, romance: 18 },
        ranges:   { closeness: [60, 79], trust: [55, 79], romance: [5, 39] },
        minimums: { closeness: 60, trust: 55, romance: 5 },
        tone: '明显比普通朋友更亲近。存在较强依赖、优先级和私人信任，但不自动等于恋爱。'
    },
    '特殊关系': {
        defaults: { closeness: 72, trust: 70, romance: 30 },
        ranges:   { closeness: [65, 84], trust: [65, 84], romance: [20, 49] },
        minimums: { closeness: 65, trust: 65, romance: 20 },
        tone: '双方已经具有普通朋友以上的特殊性，会明显在意对方，但关系定义仍未完全明确。'
    },
    '暧昧': {
        defaults: { closeness: 75, trust: 74, romance: 45 },
        ranges:   { closeness: [70, 89], trust: [70, 89], romance: [35, 69] },
        minimums: { closeness: 70, trust: 70, romance: 35 },
        tone: '双方具有明显的特殊吸引与暧昧张力，主动靠近和在意增加，但尚未正式确认。'
    },
    '明确喜欢': {
        defaults: { closeness: 78, trust: 78, romance: 65 },
        ranges:   { closeness: [75, 94], trust: [75, 94], romance: [50, 89] },
        minimums: { closeness: 75, trust: 75, romance: 50 },
        tone: '喜欢已经成为明确事实。表达和关心应明显超越暧昧，但如果尚未确认交往，仍保留关系确认这一步。'
    },
    '恋爱关系': {
        defaults: { closeness: 80, trust: 80, romance: 50 },
        ranges:   { closeness: [80, 100], trust: [80, 100], romance: [50, 100] },
        minimums: { closeness: 80, trust: 80, romance: 50 },
        tone: '双方已经正式确认恋爱关系。日常互动应具有恋人之间的默认熟悉、关心、亲密和共同习惯，而不是继续按暧昧期相处。'
    }
};

const RELATION_DEFAULT = { closeness: 0, trust: 0, romance: 0, stage: '陌生' };

function getStageConfig(stage) {
    return RELATION_STAGE_CONFIG[stage] || RELATION_STAGE_CONFIG['陌生'];
}

function inferRelationshipStage(closeness, trust, romance) {
    const c = clamp100(closeness);
    const t = clamp100(trust);
    const r = clamp100(romance);

    for (let i = REL_STAGES.length - 1; i >= 0; i--) {
        const stage = REL_STAGES[i];
        const min = getStageConfig(stage).minimums;
        if (c >= min.closeness && t >= min.trust && r >= min.romance) return stage;
    }
    return '陌生';
}

function relationshipStageProgress(stage, closeness, trust, romance) {
    const cfg = getStageConfig(stage);
    const values = {
        closeness: clamp100(closeness),
        trust: clamp100(trust),
        romance: clamp100(romance),
    };
    const dims = ['closeness', 'trust', 'romance'];
    const parts = dims.map(key => {
        const [lo, hi] = cfg.ranges[key];
        if (hi <= lo) return values[key] >= hi ? 1 : 0;
        return Math.max(0, Math.min(1, (values[key] - lo) / (hi - lo)));
    });
    return parts.reduce((a, b) => a + b, 0) / parts.length;
}

function relationshipIntensityLabel(stage, closeness, trust, romance) {
    const p = relationshipStageProgress(stage, closeness, trust, romance);
    if (p < 0.20) return '初段';
    if (p < 0.50) return '稳定';
    if (p < 0.80) return '深度';
    return '极高';
}

function buildRelationshipTexture(stage, closeness, trust, romance) {
    const intensity = relationshipIntensityLabel(stage, closeness, trust, romance);
    const cfg = getStageConfig(stage);
    const c = clamp100(closeness);
    const t = clamp100(trust);
    const r = clamp100(romance);

    const closenessText =
        c >= 90 ? '相处非常自然，主动联系、靠近、分享生活和一起行动都已经高度日常化。'
      : c >= 75 ? '相处明显亲近，会主动创造相处时间并自然分享私人日常。'
      : c >= 55 ? '相处舒服，主动交流和共同活动较自然。'
      : c >= 30 ? '已经熟悉，可以自然延长对话和记住对方的小习惯。'
      : '仍保留明显社交距离。';

    const trustText =
        t >= 90 ? '信任极高，愿意把脆弱、烦恼和重要私人事情交给对方，也会默认对方站在自己这边。'
      : t >= 75 ? '信任很高，可以主动求助、坦白烦恼并接受对方介入私人事务。'
      : t >= 55 ? '已经建立稳定信赖，遇到事情会考虑找对方。'
      : t >= 30 ? '存在基础信任，但较私人的内容仍会保留。'
      : '信任尚浅，不应默认分享敏感信息。';

    const romanceText =
        r >= 90 ? '恋爱情感极强，会明显想念、主动表达喜欢、寻求陪伴和恋人式亲密；害羞也不应抹掉坦率。'
      : r >= 70 ? '恋爱情感很强，会频繁在意对方、主动靠近，并更愿意表达喜欢和需要。'
      : r >= 50 ? '恋爱情感已经明确存在，应有超越普通朋友的在意、吸引和亲密倾向。'
      : r >= 30 ? '存在明显特殊吸引和暧昧感，但表达仍可能谨慎。'
      : r >= 10 ? '可能存在轻微心动或特殊关注，但不要过早写成恋爱。'
      : '基本不以恋爱情感驱动行为。';

    return {
        intensity,
        summary: `${stage}·${intensity}`,
        stageTone: cfg.tone,
        closenessText,
        trustText,
        romanceText,
    };
}

function relationRangeText(stage) {
    const cfg = getStageConfig(stage);
    const r = cfg.ranges;
    return `亲近 ${r.closeness[0]}–${r.closeness[1]} · 信任 ${r.trust[0]}–${r.trust[1]} · 恋爱 ${r.romance[0]}–${r.romance[1]}`;
}


function analyzeRelationshipBalance(closeness, trust, romance) {
    const c = clamp100(closeness), t = clamp100(trust), r = clamp100(romance);
    const dc = r - c, dt = r - t;
    if (dc >= 45 || dt >= 45) return {
        level: 'severe', label: '三维严重失衡',
        text: '恋爱情感远高于亲近度/信任度。自然慢热发展通常不应长期出现；手动保存时AI会理解为“很喜欢，但现实关系与信任尚未跟上”，不会自动变成恋人。'
    };
    if (dc >= 30 || dt >= 30) return {
        level: 'warning', label: '恋爱情感明显领先',
        text: '可以作为特殊或手动状态存在，但自然剧情中应有明确原因；关系阶段仍按三维综合门槛判断。'
    };
    return { level:'normal', label:'三维关系协调', text:'三个维度处于可自然解释的范围内。' };
}

function relationshipSemanticProfile(stage, closeness, trust, romance) {
    const c=clamp100(closeness), t=clamp100(trust), r=clamp100(romance);
    const texture=buildRelationshipTexture(stage,c,t,r);
    const balance=analyzeRelationshipBalance(c,t,r);
    let combination='';
    if ((r-c>=30 || r-t>=30) && r>=50) {
        combination='恋爱情感显著领先于现实关系：可以非常在意、喜欢、想接近陈予哲，甚至具有强烈暗恋/单恋倾向；但亲近与信任尚未跟上，不能使用长期恋人式默认亲密、深层依赖或高度私人默契，也不能仅凭恋爱情感高就升级为恋爱关系。';
    } else if (c>=80 && t>=80 && r<30) {
        combination='高度亲近与信任、恋爱情感较低：更接近挚友、深度伙伴或高度信赖关系，不应因为很熟很信任就强行写成恋爱。';
    } else if (stage==='恋爱关系') {
        combination='双方已经正式交往；三个数值决定同一恋爱关系内部深浅。数值越高，相处越自然、信任越深、主动表达与恋人式亲密越明显。';
    } else {
        combination='按关系阶段与三维数值共同演绎，不把任一单项数值当成自动升级关系的充分条件。';
    }
    return {...texture,balance,combination};
}

let state = { ...DEFAULT_STATE };
let panelOpen = false;
let actionLock = false;
let oneShotArmed = false;
let oneShotClearTimer = null;
let activeOneShotInstruction = '';
let directorLoudGenerationActive = false;
let mvuReady = false;
let timeCommitReconcileBusy = false;
let timeCommitLastRepairAt = 0;
let refreshTimer = null;
let timelineGuardBusy = false;
let timeSettlementBusy = false;
let timeCaptureBusy = false;
// 每次世界时钟写入都会递增。延迟读回只能修复它自己发起的那次写入，
// 一旦玩家手动校正、回滚或其他权威来源写入，旧定时器立即失效。
let worldClockWriteRevision = 0;

// v1.5：关系编辑器的“脏状态”。
// 用户一旦开始输入，就暂停自动把 MVU 旧值重新灌回输入框。
let relationEditorDirty = false;

function ctx() {
    return window.SillyTavern?.getContext?.();
}

function notify(message, type = 'info') {
    if (window.toastr?.[type]) window.toastr[type](message, '日比谷导演面板');
    else console.log(`[${EXT}] ${message}`);
}

function esc(s) {
    return String(s ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function cloneData(value) {
    try { return structuredClone(value); }
    catch { return JSON.parse(JSON.stringify(value)); }
}

function getPath(obj, path) {
    return String(path).split('.').reduce((acc, key) => acc == null ? undefined : acc[key], obj);
}

function setPath(obj, path, value) {
    const keys = String(path).split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i];
        if (!cur[k] || typeof cur[k] !== 'object') cur[k] = {};
        cur = cur[k];
    }
    cur[keys[keys.length - 1]] = value;
}

function clamp100(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, Math.round(n)));
}

// ============================================================
// MVU：v1.3 改为官方接口直接读取，不再依赖聊天状态栏 DOM
// ============================================================

async function waitForMvu(timeoutMs = 15000) {
    if (globalThis.Mvu?.getMvuData) {
        mvuReady = true;
        return true;
    }

    try {
        if (typeof globalThis.waitGlobalInitialized === 'function') {
            await Promise.race([
                globalThis.waitGlobalInitialized('Mvu'),
                new Promise((_, reject) => setTimeout(() => reject(new Error('MVU wait timeout')), timeoutMs))
            ]);
        }
    } catch (e) {
        console.warn(`[${EXT}] waitGlobalInitialized failed/timeout`, e);
    }

    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
        if (globalThis.Mvu?.getMvuData) {
            mvuReady = true;
            return true;
        }
        await new Promise(r => setTimeout(r, 250));
    }

    mvuReady = false;
    return false;
}

function getLatestMvuData() {
    if (!globalThis.Mvu?.getMvuData) return null;

    try {
        // MVU 官方文档：message_id:-1 = 最新楼层
        return globalThis.Mvu.getMvuData({ type: 'message', message_id: -1 });
    } catch (e) {
        console.warn(`[${EXT}] Mvu.getMvuData(-1) failed`, e);
        return null;
    }
}

function getRawLatestStatData() {
    return getLatestMvuData()?.stat_data ?? null;
}

function committedClockOverride() {
    const item = state?.timeCommittedOverride;
    const clock = strictWorldClock(item || {});
    if (!item || !clock) return null;
    return { ...item, ...clock };
}

function applyCommittedClockOverrideToStat(stat) {
    if (!stat || typeof stat !== 'object') return stat;
    const override = committedClockOverride();
    if (!override) return stat;
    const rawClock = strictWorldClock(stat?.世界状态 || {});
    // 最新MVU已经追上或超过提交目标时，不再覆盖读取结果。清理由异步reconcile负责。
    if (rawClock && rawClock.epochMinutes >= override.epochMinutes) return stat;

    const next = cloneData(stat);
    setPath(next, '世界状态.date', override.date);
    setPath(next, '世界状态.weekday', override.weekday || weekdayZhFromDate(override.date));
    setPath(next, '世界状态.time', override.time);
    if (String(override.location || '').trim()) {
        setPath(next, '世界状态.location', String(override.location).trim());
    }
    if (override.environment && typeof override.environment === 'object') {
        for (const [key, value] of Object.entries(override.environment)) {
            setPath(next, `自然环境.${key}`, cloneData(value));
        }
    }
    return next;
}

function getLatestStatData() {
    // v3.10.23：UI、下一轮时间事务、关系日志等一律读取“最新有效状态”。
    // 若MVU刚被迟到的旧写入短暂覆盖，则在同步窗口内使用已提交权威时钟，避免顶部显示倒退。
    return applyCommittedClockOverrideToStat(getRawLatestStatData());
}

function enforceCommittedClockOnVariables(nextVariables) {
    if (!nextVariables?.stat_data) return nextVariables;
    const override = committedClockOverride();
    if (!override) return nextVariables;
    const nextClock = strictWorldClock(nextVariables.stat_data?.世界状态 || {});
    if (nextClock && nextClock.epochMinutes >= override.epochMinutes) return nextVariables;
    const next = cloneData(nextVariables);
    next.stat_data = applyCommittedClockOverrideToStat(next.stat_data);
    return next;
}

async function replaceLatestMvuData(nextVariables, { bypassCommittedClock = false } = {}) {
    if (!globalThis.Mvu?.replaceMvuData) {
        throw new Error('Mvu.replaceMvuData 尚未初始化');
    }

    // 非时间模块的迟到写入不得把刚刚结算好的时钟重新写回旧值。
    // 真正建立/回滚/手动修改权威时间的调用显式 bypass。
    const payload = bypassCommittedClock ? nextVariables : enforceCommittedClockOnVariables(nextVariables);
    await globalThis.Mvu.replaceMvuData(
        payload,
        { type: 'message', message_id: -1 }
    );
}

async function updateMvu(pathsToValues) {
    const variables=getLatestMvuData();
    if(!variables?.stat_data){notify('没有读取到最新楼层的 stat_data。先确认 MVU 已初始化并生成至少一条回复。','warning'); return false;}
    const next=cloneData(variables);
    for(const [path,value] of Object.entries(pathsToValues)) setPath(next.stat_data,path,value);
    try{
        const writesWorldClock = Object.keys(pathsToValues || {}).some(path => path === '世界状态.date' || path === '世界状态.time');
        await replaceLatestMvuData(next, { bypassCommittedClock: writesWorldClock });
        relationEditorDirty=false; renderWorldStatus(); renderRelationEditor(true); renderRelationshipOverrideState();
        await applyPersistentPrompt();
        return true;
    }catch(e){console.error(`[${EXT}] replaceLatestMvuData failed`,e); notify(`MVU 写入失败：${e?.message??e}`,'error'); return false;}
}

function getNarrativeChatMessageCount() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];
    return chat.filter(message => !message?.is_system).length;
}

function getNarrativeChatMessages() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];
    return chat.filter(message => !message?.is_system);
}

function messageNarrativeText(message) {
    if (!message || typeof message !== 'object') return '';
    return String(message.mes ?? message.message ?? message.text ?? message.content ?? '').trim();
}

function getRecentNarrativeText(maxMessages = 4) {
    return getNarrativeChatMessages()
        .slice(-Math.max(1, Number(maxMessages) || 4))
        .map(messageNarrativeText)
        .filter(Boolean)
        .join('\n');
}

function worldSnapshotFromStat(stat, source = 'latest') {
    const world = stat?.世界状态 || {};
    return {
        date: String(world.date || '').trim(),
        weekday: String(world.weekday || '').trim(),
        time: String(world.time || '').trim(),
        location: String(world.location || '').trim(),
        currentScene: String(world.current_scene || '').trim(),
        source: String(source || 'latest'),
        narrativeCount: getNarrativeChatMessageCount(),
        savedAt: Date.now(),
    };
}

function parseWorldSnapshotDateTime(snapshot) {
    const dm = String(snapshot?.date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = String(snapshot?.time || '').match(/^(\d{1,2}):(\d{2})/);
    if (!dm || !tm) return null;
    const date = new Date(
        Number(dm[1]),
        Number(dm[2]) - 1,
        Number(dm[3]),
        Number(tm[1]),
        Number(tm[2]),
        0,
        0
    );
    return Number.isNaN(date.getTime()) ? null : date;
}

function isWorldSnapshotUsable(snapshot) {
    return !!(
        snapshot &&
        parseWorldSnapshotDateTime(snapshot) &&
        String(snapshot.weekday || '').trim() &&
        String(snapshot.location || '').trim()
    );
}

function isLegacyBootstrapSnapshot(snapshot) {
    if (!snapshot) return false;
    const scene = String(snapshot.currentScene || snapshot.current_scene || '').trim();
    return (
        String(snapshot.date || '').trim() === LEGACY_WORLD_BOOTSTRAP.date &&
        String(snapshot.weekday || '').trim() === LEGACY_WORLD_BOOTSTRAP.weekday &&
        String(snapshot.time || '').trim() === LEGACY_WORLD_BOOTSTRAP.time &&
        String(snapshot.location || '').trim() === LEGACY_WORLD_BOOTSTRAP.location &&
        LEGACY_WORLD_BOOTSTRAP.sceneNeedles.every(needle => scene.includes(needle))
    );
}

function isExactGameStartWorldTime(stat) {
    const world = stat?.世界状态 || {};
    return (
        String(world.date || '').trim() === GAME_START_WORLD.date &&
        String(world.weekday || '').trim() === GAME_START_WORLD.weekday &&
        String(world.time || '').trim() === GAME_START_WORLD.time &&
        String(world.location || '').trim() === GAME_START_WORLD.location
    );
}

function sameWorldSnapshot(a, b) {
    if (!a || !b) return false;
    return ['date','weekday','time','location','currentScene'].every(key =>
        String(a[key] || '').trim() === String(b[key] || '').trim()
    );
}

function recentNarrativeClearlyPreApril() {
    const text = getRecentNarrativeText(6);
    if (!text) return false;
    return [
        '距离四月的新学期正式开始，还有几天',
        '距离四月的新学期',
        '新学期正式开始，还有几天',
        '离开学还有几天',
        '三月二十八',
        '3月28日',
        '03-28',
    ].some(needle => text.includes(needle));
}

function recentNarrativeClearlySupportsApril8Start() {
    const text = getRecentNarrativeText(6);
    if (!text) return false;
    const hasApril8 = /(?:2026[-/.年]\s*0?4[-/.月]\s*0?8|4月8日|四月八日)/.test(text);
    const hasSchoolStart = /(新学期|开学|始业式|入学式|正式上学|第一天上学|转学第一天)/.test(text);
    return hasApril8 && hasSchoolStart;
}

function getMvuDataAtMessageId(messageId) {
    if (!globalThis.Mvu?.getMvuData) return null;
    try {
        return globalThis.Mvu.getMvuData({ type: 'message', message_id: messageId });
    } catch {
        return null;
    }
}

function findPreviousTrustedWorldSnapshot() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];
    if (!chat.length || !globalThis.Mvu?.getMvuData) return null;

    // 最新楼层可能正被旧初始变量污染，因此从前一楼层向前找。
    // 最多扫描120个消息层，避免超长聊天造成不必要开销。
    const startIndex = Math.max(0, chat.length - 2);
    const stopIndex = Math.max(0, startIndex - 119);
    for (let messageId = startIndex; messageId >= stopIndex; messageId--) {
        const data = getMvuDataAtMessageId(messageId);
        const stat = data?.stat_data;
        if (!stat) continue;
        const snapshot = worldSnapshotFromStat(stat, `message:${messageId}`);
        if (!isWorldSnapshotUsable(snapshot)) continue;
        if (isLegacyBootstrapSnapshot(snapshot)) continue;
        return snapshot;
    }
    return null;
}

async function rememberTrustedWorldSnapshot(stat, source = 'latest') {
    const snapshot = worldSnapshotFromStat(stat, source);
    if (!isWorldSnapshotUsable(snapshot) || isLegacyBootstrapSnapshot(snapshot)) return false;

    const start = new Date(2026, 2, 28, 15, 30, 0, 0);
    const current = parseWorldSnapshotDateTime(snapshot);
    if (!current || current.getTime() < start.getTime()) return false;

    if (sameWorldSnapshot(state.lastTrustedWorldState, snapshot)) return false;
    state.lastTrustedWorldState = snapshot;
    state.timelineGuardVersion = 1;
    await saveStateToMetadata();
    return true;
}

function inferLocationIdFromSnapshot(snapshot) {
    const text = `${snapshot?.location || ''} ${snapshot?.currentScene || ''}`;
    let best = null;
    let bestLen = 0;
    for (const location of MAP_LOCATIONS) {
        for (const alias of [location.name, ...(location.aliases || [])]) {
            const needle = String(alias || '').trim();
            if (needle && text.includes(needle) && needle.length > bestLen) {
                best = location.id;
                bestLen = needle.length;
            }
        }
    }
    return best;
}

async function restoreWorldSnapshotToLatest(variables, snapshot, reason = 'timeline-repair') {
    if (!variables?.stat_data || !isWorldSnapshotUsable(snapshot)) return false;
    const next = cloneData(variables);
    setPath(next.stat_data, '世界状态.date', snapshot.date);
    setPath(next.stat_data, '世界状态.weekday', snapshot.weekday);
    setPath(next.stat_data, '世界状态.time', snapshot.time);
    setPath(next.stat_data, '世界状态.location', snapshot.location);
    if (String(snapshot.currentScene || '').trim()) {
        setPath(next.stat_data, '世界状态.current_scene', snapshot.currentScene);
    }
    await replaceLatestMvuData(next);

    const inferredLocationId = inferLocationIdFromSnapshot(snapshot);
    if (inferredLocationId) state.mapCurrentLocationId = inferredLocationId;
    state.lastTrustedWorldState = {
        ...snapshot,
        source: reason,
        narrativeCount: getNarrativeChatMessageCount(),
        savedAt: Date.now(),
    };
    state.timelineGuardVersion = 1;
    await saveStateToMetadata();
    return true;
}

async function repairLegacyWorldBootstrapIfNeeded(variables = null) {
    const currentVariables = variables || getLatestMvuData();
    if (!currentVariables?.stat_data) return false;
    const currentSnapshot = worldSnapshotFromStat(currentVariables.stat_data, 'latest');
    if (!isLegacyBootstrapSnapshot(currentSnapshot)) return false;

    const saved = state.lastTrustedWorldState;
    const savedUsable = isWorldSnapshotUsable(saved) && !isLegacyBootstrapSnapshot(saved);
    const previous = savedUsable ? saved : findPreviousTrustedWorldSnapshot();

    // 4月8日未来本来可能成为真正剧情，因此不能“见到这个日期就回滚”。
    // 若最近正文明确写到了4月8日开学节点，则接受当前状态，并把它视为真实推进。
    if (recentNarrativeClearlySupportsApril8Start()) {
        state.lastTrustedWorldState = {
            ...currentSnapshot,
            source: 'legitimate-april8',
            narrativeCount: getNarrativeChatMessageCount(),
            savedAt: Date.now(),
        };
        await saveStateToMetadata();
        return false;
    }

    // 如果上一份可信状态本来就已经在4月8日前后（36小时内），说明时间线很可能是真的自然推进到这里，
    // 不因为恰好命中旧签名就回滚。真正的旧模板污染通常会从3月末突然跳到4月8日这一整套固定值。
    if (previous) {
        const previousTime = parseWorldSnapshotDateTime(previous);
        const currentTime = parseWorldSnapshotDateTime(currentSnapshot);
        if (previousTime && currentTime) {
            const gapMinutes = (currentTime.getTime() - previousTime.getTime()) / 60000;
            if (gapMinutes >= 0 && gapMinutes <= 36 * 60) {
                state.lastTrustedWorldState = {
                    ...currentSnapshot,
                    source: 'nearby-legitimate-april8',
                    narrativeCount: getNarrativeChatMessageCount(),
                    savedAt: Date.now(),
                };
                await saveStateToMetadata();
                return false;
            }
        }
    }

    // 如果最近正文明确仍在开学前，或存在上一楼层可信状态且它并非4月8日旧签名，
    // 视为“重新读取初始变量 / 旧模板”覆盖了最新楼层，恢复最近可信状态。
    const shouldRepair = recentNarrativeClearlyPreApril() || !!previous;
    if (!shouldRepair) {
        console.warn(`[${EXT}] legacy 2026-04-08 bootstrap signature detected, but no safe prior world snapshot is available; no automatic rollback performed.`);
        return false;
    }

    let target = previous;
    if (!target) {
        // 极端兜底：没有上一楼层MVU，但正文明确仍在开学前。
        // 仅此情况下回到正式起点；优先避免继续使用已经确认废弃的4月8日旧初始化。
        target = {
            date: GAME_START_WORLD.date,
            weekday: GAME_START_WORLD.weekday,
            time: GAME_START_WORLD.time,
            location: GAME_START_WORLD.location,
            currentScene: GAME_START_WORLD.currentScene,
            source: 'game-start-fallback',
        };
    }

    await restoreWorldSnapshotToLatest(currentVariables, target, 'legacy-bootstrap-repair');
    console.warn(`[${EXT}] legacy 2026-04-08 07:50 world bootstrap was detected and repaired from ${target.source || 'trusted snapshot'}.`);
    notify('检测到旧版“4月8日 07:50 日比谷高校”初始变量覆盖，已恢复最近可信世界状态。', 'warning');
    return true;
}

async function ensureGameStartWorldTimeBaseline() {
    let variables = getLatestMvuData();
    if (!variables?.stat_data) return false;

    // v3.8.5：一致性检查永远运行；“开场初始化只做一次”与“持续防旧模板污染”彻底分离。
    // 即使 gameStartBaselineApplied 已经为 true，也仍会检查废弃的4月8日旧初始化签名。
    const repairedLegacy = await repairLegacyWorldBootstrapIfNeeded(variables);
    if (repairedLegacy) variables = getLatestMvuData();
    if (!variables?.stat_data) return repairedLegacy;

    const stat = variables.stat_data;
    const world = stat?.世界状态 || {};
    const narrativeCount = getNarrativeChatMessageCount();
    const narrativeChat = getNarrativeChatMessages();
    const assistantNarrativeCount = narrativeChat.filter(message => !message?.is_user).length;

    // 完整起点（尤其 location/current_scene）只允许在尚未出现任何助手正文时写入。
    const isOpeningWindow = narrativeCount <= 1 && assistantNarrativeCount === 0;

    const currentSnapshot = worldSnapshotFromStat(stat, 'latest');
    const current = parseWorldSnapshotDateTime(currentSnapshot);
    const start = new Date(2026, 2, 28, 15, 30, 0, 0);
    let changed = repairedLegacy;

    try {
        if (isOpeningWindow) {
            if (!isExactGameStartWorldTime(stat) || String(world.current_scene || '').trim() !== GAME_START_WORLD.currentScene) {
                const next = cloneData(variables);
                setPath(next.stat_data, '世界状态.date', GAME_START_WORLD.date);
                setPath(next.stat_data, '世界状态.weekday', GAME_START_WORLD.weekday);
                setPath(next.stat_data, '世界状态.time', GAME_START_WORLD.time);
                setPath(next.stat_data, '世界状态.location', GAME_START_WORLD.location);
                setPath(next.stat_data, '世界状态.current_scene', GAME_START_WORLD.currentScene);
                await replaceLatestMvuData(next);
                state.mapCurrentLocationId = GAME_START_WORLD.locationId;
                state.lastTrustedWorldState = {
                    date: GAME_START_WORLD.date,
                    weekday: GAME_START_WORLD.weekday,
                    time: GAME_START_WORLD.time,
                    location: GAME_START_WORLD.location,
                    currentScene: GAME_START_WORLD.currentScene,
                    source: 'opening-init',
                    narrativeCount,
                    savedAt: Date.now(),
                };
                changed = true;
                console.info(`[${EXT}] opening world initialized to ${GAME_START_WORLD.date} ${GAME_START_WORLD.weekday} ${GAME_START_WORLD.time} · ${GAME_START_WORLD.location}`);
            }
        } else if (current && current.getTime() < start.getTime()) {
            // 已推进聊天只修“早于硬起点”的时间，不改地点/场景。
            const next = cloneData(variables);
            setPath(next.stat_data, '世界状态.date', GAME_START_WORLD.date);
            setPath(next.stat_data, '世界状态.weekday', GAME_START_WORLD.weekday);
            setPath(next.stat_data, '世界状态.time', GAME_START_WORLD.time);
            await replaceLatestMvuData(next);
            changed = true;
            console.warn(`[${EXT}] progressed chat had a valid world time earlier than game start; clamped time only, location/scene preserved.`);
        } else if (!current) {
            console.info(`[${EXT}] progressed chat world time is temporarily unavailable; baseline calibration skipped to protect scene continuity.`);
        }

        state.gameStartBaselineApplied = true;
        state.gameStartBaselineVersion = 5;

        // 再读一次最终生效的最新楼层，记录为可信世界状态。
        const finalStat = getLatestStatData();
        if (finalStat && !isLegacyBootstrapSnapshot(worldSnapshotFromStat(finalStat))) {
            const snapshot = worldSnapshotFromStat(finalStat, 'baseline-final');
            const snapshotTime = parseWorldSnapshotDateTime(snapshot)?.getTime();
            const trustedTime = parseWorldSnapshotDateTime(state.lastTrustedWorldState)?.getTime();
            if (
                isWorldSnapshotUsable(snapshot)
                && snapshotTime >= start.getTime()
                && (!Number.isFinite(trustedTime) || snapshotTime >= trustedTime)
            ) {
                state.lastTrustedWorldState = snapshot;
            }
        }
        state.timelineGuardVersion = 1;
        await saveStateToMetadata();
        return changed;
    } catch (error) {
        console.warn(`[${EXT}] game start / timeline guard failed`, error);
        return repairedLegacy;
    }
}

// ============================================================
// v3.9.0 单轮世界时间事务 + 东京自然环境派生
// ============================================================

function strictWorldClock(value) {
    const date = String(value?.date || '').trim();
    const time = String(value?.time || '').trim();
    const dm = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = time.match(/^(\d{1,2}):(\d{2})$/);
    if (!dm || !tm) return null;
    const year = Number(dm[1]);
    const month = Number(dm[2]);
    const day = Number(dm[3]);
    const hour = Number(tm[1]);
    const minute = Number(tm[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    const epochMinutes = Math.floor(Date.UTC(year, month - 1, day, hour, minute) / 60000);
    const check = new Date(epochMinutes * 60000);
    if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
    return { date, time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`, epochMinutes };
}

function clockFromEpochMinutes(epochMinutes) {
    const d = new Date(Math.round(Number(epochMinutes) || 0) * 60000);
    const date = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const time = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
    return { date, time, weekday: weekdayZhFromDate(date), epochMinutes: Math.floor(d.getTime() / 60000) };
}

function shiftWorldClock(clock, minutes) {
    const parsed = strictWorldClock(clock);
    if (!parsed) return null;
    return clockFromEpochMinutes(parsed.epochMinutes + Math.round(Number(minutes) || 0));
}

function worldClockDifferenceMinutes(from, to) {
    const a = strictWorldClock(from);
    const b = strictWorldClock(to);
    if (!a || !b) return null;
    return b.epochMinutes - a.epochMinutes;
}

function minutesToClockText(totalMinutes) {
    const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
}

function dayOfYearUtc(dateText) {
    const m = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return 1;
    const start = Date.UTC(Number(m[1]), 0, 1);
    const current = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Math.floor((current - start) / 86400000) + 1;
}

function calculateTokyoSunTimes(dateText) {
    const day = dayOfYearUtc(dateText);
    const gamma = (2 * Math.PI / 365) * (day - 1);
    const equationOfTime = 229.18 * (
        0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
    );
    const declination =
        0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
        - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
        - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
    const latitude = TOKYO_GEO.lat * Math.PI / 180;
    const zenith = 90.833 * Math.PI / 180;
    const cosHourAngle = (Math.cos(zenith) / (Math.cos(latitude) * Math.cos(declination))) - Math.tan(latitude) * Math.tan(declination);
    const hourAngle = Math.acos(Math.max(-1, Math.min(1, cosHourAngle))) * 180 / Math.PI;
    const solarNoon = 720 - 4 * TOKYO_GEO.lng - equationOfTime + TOKYO_GEO.timezoneHours * 60;
    const sunriseMinutes = Math.round(solarNoon - hourAngle * 4);
    const sunsetMinutes = Math.round(solarNoon + hourAngle * 4);
    return {
        sunrise: minutesToClockText(sunriseMinutes),
        sunset: minutesToClockText(sunsetMinutes),
        sunriseMinutes,
        sunsetMinutes,
    };
}

function deriveTokyoSeason(dateText) {
    const m = String(dateText || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    const month = Number(m?.[1] || 4);
    const day = Number(m?.[2] || 1);
    if (month === 3) return { season: '春季', phase: day <= 15 ? '初春，仍可能偏冷' : '春季渐暖' };
    if (month === 4) return { season: '春季', phase: '春季，新学年时段' };
    if (month === 5) return { season: '春季', phase: day <= 20 ? '暮春' : '暮春至初夏过渡' };
    if (month === 6) return { season: '夏季', phase: '初夏与梅雨时段' };
    if (month === 7) return { season: '夏季', phase: day <= 15 ? '梅雨末期至盛夏' : '盛夏' };
    if (month === 8) return { season: '夏季', phase: '盛夏，高温高湿' };
    if (month === 9) return { season: '秋季', phase: day <= 20 ? '残暑与初秋过渡' : '初秋' };
    if (month === 10) return { season: '秋季', phase: '秋季，逐渐凉爽' };
    if (month === 11) return { season: '秋季', phase: day <= 15 ? '深秋' : '深秋至初冬过渡' };
    if (month === 12) return { season: '冬季', phase: '初冬，日照较短' };
    if (month === 1) return { season: '冬季', phase: '隆冬，寒冷干燥' };
    return { season: '冬季', phase: '冬末，仍然寒冷' };
}

function deriveDaylightPhase(timeText, sun) {
    const tm = String(timeText || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!tm) return '未知';
    const minutes = Number(tm[1]) * 60 + Number(tm[2]);
    const rise = sun.sunriseMinutes;
    const set = sun.sunsetMinutes;
    if (minutes < rise - 60) return '深夜';
    if (minutes < rise - 30) return '黎明前';
    if (minutes < rise + 25) return '晨光';
    if (minutes < 10 * 60) return '清晨';
    if (minutes < Math.max(12 * 60, set - 90)) return '白昼';
    if (minutes < set - 60) return '下午';
    if (minutes < set) return '傍晚';
    if (minutes < set + 20) return '日落';
    if (minutes < set + 45) return '暮色';
    return '夜晚';
}

function deterministicUnit(text) {
    const raw = String(text || '');
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i += 1) {
        hash ^= raw.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) / 4294967295;
}

function generateTokyoWeather(dateText, location = '') {
    const month = Number(String(dateText || '').slice(5, 7)) || 4;
    const unit = deterministicUnit(`${dateText}|${location}|hibiya-weather-v1`);
    let weather = '晴';
    let trend = '天气总体稳定';
    if (month === 6 || (month === 7 && Number(String(dateText).slice(8, 10)) <= 15)) {
        if (unit < 0.34) weather = '小雨';
        else if (unit < 0.66) weather = '阴';
        else if (unit < 0.86) weather = '多云';
        else weather = '晴';
        trend = weather.includes('雨') ? '梅雨云系持续，短时间内不应突然放晴' : '梅雨时段云量可能逐渐变化';
    } else if (month === 7 || month === 8) {
        if (unit < 0.56) weather = '晴';
        else if (unit < 0.78) weather = '多云';
        else if (unit < 0.91) weather = '阴';
        else weather = '雷阵雨';
        trend = weather === '雷阵雨' ? '对流天气，变化应有云量与风势铺垫' : '夏季炎热，午后才可能逐渐出现对流变化';
    } else if (month === 12 || month <= 2) {
        if (unit < 0.65) weather = '晴';
        else if (unit < 0.88) weather = '多云';
        else if (unit < 0.97) weather = '阴';
        else weather = '小雪';
        trend = '冬季偏干燥，天气变化保持低频';
    } else {
        if (unit < 0.52) weather = '晴';
        else if (unit < 0.78) weather = '多云';
        else if (unit < 0.91) weather = '阴';
        else weather = '小雨';
        trend = weather.includes('雨') ? '降雨应保持连续并自然转弱或增强' : '天气总体稳定，云量可缓慢变化';
    }
    return { weather, trend };
}

function estimateTokyoTemperature(clock, weather) {
    const parsed = strictWorldClock(clock);
    if (!parsed) return '';
    const month = Number(parsed.date.slice(5, 7));
    const hour = Number(parsed.time.slice(0, 2));
    const mean = TOKYO_MONTHLY_MEAN_C[month - 1] ?? 16;
    const dailyOffset = (deterministicUnit(`${parsed.date}|temperature`) - 0.5) * 6;
    const timeOffset = Math.cos(((hour - 14) / 24) * 2 * Math.PI) * 3;
    const weatherOffset = /雨|雪/.test(weather) ? -2 : weather === '阴' ? -1 : 0;
    return String(Math.round(mean + dailyOffset + timeOffset + weatherOffset));
}

function deriveNaturalEnvironment(stat, clock, { elapsedMinutes = 0, forceWeatherRefresh = false } = {}) {
    const world = stat?.世界状态 || {};
    const current = stat?.自然环境 || {};
    const season = deriveTokyoSeason(clock.date);
    const sun = calculateTokyoSunTimes(clock.date);
    const crossedDate = String(current.weather_date || '') !== clock.date;
    const hour = Number(clock.time.slice(0, 2));
    const shouldRefreshWeather =
        !String(current.weather || '').trim()
        || forceWeatherRefresh
        || (crossedDate && (Number(elapsedMinutes || 0) >= 180 || hour >= 5));
    const generated = shouldRefreshWeather
        ? generateTokyoWeather(clock.date, world.location || '')
        : { weather: String(current.weather), trend: String(current.weather_trend || '天气总体稳定') };
    const weatherSince = shouldRefreshWeather
        ? `${clock.date} ${clock.time}`
        : String(current.weather_since || `${clock.date} ${clock.time}`);
    const weatherDate = shouldRefreshWeather ? clock.date : String(current.weather_date || clock.date);
    const source = shouldRefreshWeather
        ? '东京季节气候初始化'
        : String(current.weather_source || '持续天气状态');
    return {
        season: season.season,
        season_phase: season.phase,
        weather: generated.weather,
        weather_since: weatherSince,
        weather_date: weatherDate,
        weather_trend: generated.trend,
        weather_source: source,
        temperature_c: estimateTokyoTemperature(clock, generated.weather),
        sunrise: sun.sunrise,
        sunset: sun.sunset,
        daylight_phase: deriveDaylightPhase(clock.time, sun),
    };
}

function currentTimePolicy() {
    if (state.mapPendingTravel) return 'external_fixed';
    if ((state.heroinePerspectiveMode || 'protagonist') === 'observe') return 'parallel';
    if ((state.heroinePerspectiveMode || 'protagonist') === 'control') return 'auto_global';
    const match = getLatestStatData()?.当前比赛状态 || {};
    if (match.active === true || String(match.active).toLowerCase() === 'true') return 'basketball_clock';
    if (state.sceneActive && state.sceneClosing) return 'auto_close';
    if (state.sceneActive) return 'auto_scene';
    return 'auto';
}

function captureTimeTransactionStart() {
    const stat = getLatestStatData() || {};
    const snapshot = worldSnapshotFromStat(stat, 'time-transaction-start');
    const match = stat?.当前比赛状态 || {};
    const latestAssistant = getLatestAssistantNarrativeMessage();
    return {
        world: snapshot,
        assistantSignature: latestAssistant
            ? basketballLedgerEventSignature(`assistant:${latestAssistant.index}:${latestAssistant.text}`)
            : '',
        match: {
            active: match.active === true || String(match.active).toLowerCase() === 'true',
            period: String(match.period || ''),
            clock: String(match.clock || ''),
        },
    };
}

async function beginTimeTransaction({ source = 'normal', policy = '', targetDate = '', targetTime = '', targetLabel = '', fallbackElapsedMinutes = null, force = false } = {}) {
    if (!state.timeEngineEnabled || timeCaptureBusy) return state.timePendingTransaction;
    const existing = state.timePendingTransaction;
    if (!force && existing && Number(existing.startedAt || 0) > Date.now() - 5 * 60 * 1000) return existing;
    const start = captureTimeTransactionStart();
    if (!strictWorldClock(start.world)) return null;
    const latestUser = getLatestUserNarrativeMessage();
    timeCaptureBusy = true;
    try {
        state.timePendingTransaction = {
            id: `time-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            source: String(source || 'normal'),
            policy: String(policy || currentTimePolicy()),
            targetDate: String(targetDate || ''),
            targetTime: String(targetTime || ''),
            targetLabel: String(targetLabel || ''),
            fallbackElapsedMinutes: fallbackElapsedMinutes !== null
                && fallbackElapsedMinutes !== ''
                && Number.isFinite(Number(fallbackElapsedMinutes))
                ? Math.max(0, Math.min(TIME_AUTO_MAX_MINUTES, Math.round(Number(fallbackElapsedMinutes))))
                : null,
            // 仅保存本轮生成前最近一条玩家正文，用于判断“等待到晚上/睡到明早”等大跨度时间是否确为玩家授权。
            userText: String(latestUser?.text || '').slice(-2400),
            start,
            startedAt: Date.now(),
        };
        state.timeEngineVersion = TIME_ENGINE_VERSION;
        await saveStateToMetadata();
        return state.timePendingTransaction;
    } finally {
        timeCaptureBusy = false;
    }
}

function buildTimeTransactionPromptLines() {
    const tx = state.timePendingTransaction;
    if (!tx) return [];
    const start = tx.start?.world || {};
    const lines = [
        '',
        '【本轮世界时间事务】',
        `- 事务来源：${tx.source}；时间策略：${tx.policy}。`,
        `- 本轮开始时唯一世界时钟：${start.date || '未知'} ${start.weekday || ''} ${start.time || '未知'}。`,
    ];
    if (tx.targetDate || tx.targetTime || tx.targetLabel) {
        lines.push(`- 本轮明确目标：${[tx.targetDate, tx.targetTime, tx.targetLabel].filter(Boolean).join(' ')}。`);
    }
    if (tx.policy === 'external_fixed') lines.push('- 本轮由地图/固定系统在生成后提交绝对抵达时间；只报告实际经过，不得另建第二个结束时刻。');
    if (tx.policy === 'explicit_target') lines.push('- 本轮属于明确时间快进。隐藏时间标记必须填写最终 target_date 与 target_time；不得只报告一个模糊小耗时。');
    if (tx.policy === 'parallel') lines.push('- 本轮是同一时间点的女主平行观察，elapsed_minutes必须为0；不得因为切镜头让世界时钟前进。');
    if (tx.policy === 'basketball_clock') lines.push('- 本轮世界耗时必须服从实际比赛回合、暂停、节间与比赛时钟推进，不能套用普通聊天分钟。');
    if (!['explicit_target', 'external_fixed', 'basketball_clock', 'parallel'].includes(tx.policy)) {
        lines.push('- 【玩家时间主权】普通生成不得自行把主角可支配的几十分钟或数小时概括成“等到晚上/坐到几点/转眼几小时后”。若玩家没有明确选择等待、睡眠、上课、训练、通勤等长耗时行动，就停在最近的下一决策点，把后续时间留给玩家；AI自己查看手机也无权创造一个远未来钟点。');
        lines.push('- 主角模式下短暂切到NPC镜头只能做同一时间点或近同步描写；NPC独自等待、发呆、做家务、犹豫等不能作为理由吞掉主角数小时的全局时间。');
    }
    return lines;
}

function buildNaturalLightHardBoundaryLines(world, env) {
    const currentTime = String(world?.time || '').trim();
    const sunset = String(env?.sunset || '').trim();
    const phase = String(env?.daylight_phase || '').trim() || '未知';
    const weather = String(env?.weather || '').trim() || '未知';
    const parseMinuteOfDay = (value) => {
        const m = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
        if (!m) return null;
        const h = Number(m[1]);
        const min = Number(m[2]);
        if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
        return h * 60 + min;
    };
    const nowMin = parseMinuteOfDay(currentTime);
    const sunsetMin = parseMinuteOfDay(sunset);
    const lines = [
        '',
        '【自然光照硬边界｜正文必须服从】',
        `- 当前世界时间${currentTime || '未知'}；当前天色阶段=${phase}；天气=${weather}；当日日落=${sunset || '未知'}。`,
    ];
    if (nowMin === null || sunsetMin === null) {
        lines.push('- 无法计算距日落分钟时，仍必须服从daylight_phase；不得凭“春天/阴天/室内”自行脑补已经天黑。');
        return lines;
    }
    const delta = sunsetMin - nowMin;
    if (delta > 60) {
        lines.push(`- 当前距离日落还有约${delta}分钟，客观上仍是明确白天。阴/多云只能让光线偏灰、偏冷、室内略暗，不能写成“天已经暗了 / 天黑了 / 夜色降临 / 窗外只剩昏暗 / 因为天黑不得不开灯”。`);
        lines.push('- 如果室内开灯，只能基于房间采光、个人习惯或阴天导致室内偏暗等现实理由，并同时明确窗外仍有白昼天光；不得把开灯等同于太阳已经落山。');
    } else if (delta > 30) {
        lines.push(`- 当前距离日落还有约${delta}分钟，属于晚下午但仍在日落前。可以写光线渐弱、太阳偏低或阴天更灰，但不得直接写成夜晚或完全黑下去。`);
    } else if (delta >= 0) {
        lines.push(`- 当前距离日落约${delta}分钟，可写临近日落、暮色将至；只有真正跨过${sunset}后才能写太阳已经落下。`);
    } else if (delta > -45) {
        lines.push(`- 当前已过日落约${Math.abs(delta)}分钟，属于日落后暮光阶段；可以写天色快速转暗，但仍应区分暮色与完全夜晚。`);
    } else {
        lines.push(`- 当前已过日落约${Math.abs(delta)}分钟，可按夜晚光照描写。`);
    }
    return lines;
}

function minimumElapsedMinutesForDirectorSource(tx) {
    const source = String(tx?.source || '');
    if (source === 'advanceCurrentPlot') return 1;
    if (source === 'worldActiveEvent') return 1;
    return 0;
}

function buildTimeEnginePromptLines() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};
    const env = stat?.自然环境 || {};
    return [
        '',
        '【剧情时间结算｜世界时钟单写入者】',
        '- 最新楼层MVU的世界状态.date / weekday / time是唯一当前时钟。不得在正文或变量更新器中另建一套时间。',
        '- 【禁止可见时间戳/时间状态式收尾】date / weekday / time / 日出日落 / 距离日程还有多久只用于后台一致性与自然环境判断。普通正文结尾不得附加“3月28日。下午。”“来东京第三天。”“距离晚饭还有两个小时。”“距离开学还有十天。”这一类时间摘要，也不得把这些状态拆成连续短句当作固定尾注。',
        '- 没有叙事必要时，正文完全不需要主动报日期、钟点或倒计时。需要表现时间时，只在场景内部自然使用天色、作息、角色看表/赶时间等信息；回复应优先结束在对白、动作、人物反应、环境余韵或玩家新的决策点。隐藏HIBIYA_TIME_RESULT照常负责后台结算。',
        '- 先判断本轮正文实际完成了什么，再计算现实经过时间；剧情速度只决定一轮覆盖多少内容，不是固定分钟倍率。',
        '- 纯即时表情、只接一句极短回答或同一瞬间递物可以经过0分钟；但只要本轮真实完成了有来有回的对话、连续数个动作，或“推动当前剧情”确实推进了一个小节点，就应至少经过1分钟。完整用餐、洗澡、课堂、训练、通勤、睡眠必须服从行为本身的现实耗时。',
        '- 玩家明确给出的“十分钟后、到七点、第二天早晨”等时间拥有最高优先级。',
        '- 【玩家时间主权】“剧情推进速度快”不等于AI可以替玩家决定等待。除非玩家明确选择/授权等待、睡觉、上课、训练、通勤、看电影等长耗时行动，或正在执行已经选定且客观不可瞬时完成的行为，否则不得一句概括跳过主角仍可自由行动的长时间段。',
        '- 若当前主角镜头暂时转向NPC，NPC的等待、犹豫、独处、做饭、看手机等只能作为同刻/近同步镜头；不得用“她坐到六点五十”“几个小时后她来敲门”等方式擅自推进整个世界并吞掉主角的可支配下午。',
        '- 普通生成必须在出现新的玩家可决策节点时停下，而不是替玩家决定“这段时间什么也没做”。NPC离开、通话结束、短对话结束、临时事务告一段落后，如果主角仍有自由时间，应立即停笔，把下一步交还玩家。',
        '- 【禁止为了填满回复而推进时间】回复长度、剧情速度、NPC下一次出现时间都不是跳时理由。当前16:16时，未经玩家授权不得直接写“四点半的时候……”，哪怕只跳14分钟；更不得继续写到晚饭、夜里或第二天。',
        '- 对话中提到未来安排（例如“晚饭七点”“六点五十你下来”“明天十点见”“周六两点去书店”）只是未来计划，不代表当前世界时间已经抵达该钟点，HIBIYA_TIME_RESULT不得把这种未来约定误当作本轮终点。只要钟点出现在角色台词里，除非同一句明确说“现在已经/现在是/都已经几点了”，默认一律视为计划、提醒或讨论，不得据此推进时钟。',
        '- 【AI不得自行创造绝对当前时刻】普通生成中，除非玩家本轮明确要求等待/推进到某时刻，或地图、篮球等权威系统已经给出终点，否则AI不得写“手机显示18:46”“到了六点五十”“四点半的时候”来自行决定世界时钟。若需要看手机，只能显示“本轮开始时钟 + 本轮实际短动作耗时”附近的时刻。',
        '- 正文中若明确声明“当前就是几点”（例如手机/手表显示、现在是X点、到了X点、X点的时候进入下一幕），该钟点会被面板视为“正文一致性锚点”并同步世界时钟；因此绝对禁止无依据乱写精确当前时间。它不是玩家授权：若跨越超过本轮实际行动可解释耗时，面板会标记未授权跳时并允许重生成自动回滚。',
        '- 面板若发现正文明确当前钟点超出本轮实际行动范围，会先同步到该正文钟点以避免“左边18:29、右边18:06”，同时标记为未授权时间跃迁；重生成/换候选自动回滚。若只有隐藏elapsed_minutes/target_time离谱而正文没有当前钟点，则忽略隐藏值并按真实动作短耗时纠正。',
        '- 每次正式剧情回复末尾必须输出且只输出一次HTML隐藏时间标记，正文不得解释：',
        `  <!--${TIME_MARKER_NAME}:{"mode":"auto","elapsed_minutes":2,"basis":"short_dialogue","target_date":"","target_time":"","weather":"","weather_trend":""}-->`,
        '- elapsed_minutes必须是本轮真实经过的非负整数；普通即时反应允许0。明确快进时填写最终target_date/target_time，并让elapsed_minutes与目标一致。',
        '- 纯女主观察/切幕mode写parallel且elapsed_minutes写0；若女主控制确实推进了长行动，mode写advance并报告真实耗时。',
        '- weather与weather_trend通常留空。只有正文中已经真实发生、且具有季节与过程铺垫的天气转变，或作者明确指定天气时才填写；不得为增加变化而每轮随机改天。',
        '- 面板会在生成后统一提交世界时钟；变量更新阶段不得再自行给date/time重复加时。',
        `- 【后台锚点，不要在正文末尾复述】当前自然环境：${env.season || '待同步'} / ${env.season_phase || '待同步'} / ${env.weather || '待同步'} / ${env.temperature_c ? `${env.temperature_c}°C` : '温度待同步'} / ${env.daylight_phase || '天色待同步'}。`,
        `- 【后台锚点，不要在正文末尾复述】当前太阳参考：日出${env.sunrise || '--:--'}，日落${env.sunset || '--:--'}；当前世界时间${world.date || ''} ${world.time || ''}。环境描写需与这些客观锚点一致，但不要求把日期/时刻/倒计时写进正文。`,
        ...buildNaturalLightHardBoundaryLines(world, env),
        ...buildTimeTransactionPromptLines(),
    ];
}

function parseTimeMarker(text) {
    const source = String(text || '');
    const regex = /<!--\s*HIBIYA_TIME_RESULT\s*:\s*(\{[\s\S]*?\})\s*-->/gi;
    let match;
    let latest = null;
    while ((match = regex.exec(source))) {
        try {
            const data = JSON.parse(match[1]);
            latest = {
                raw: match[0],
                mode: String(data?.mode || 'auto'),
                elapsedMinutes: Math.max(0, Math.min(TIME_AUTO_MAX_MINUTES, Math.round(Number(data?.elapsed_minutes) || 0))),
                basis: String(data?.basis || '').slice(0, 160),
                targetDate: String(data?.target_date || '').trim(),
                targetTime: String(data?.target_time || '').trim(),
                weather: SUPPORTED_WEATHER.has(String(data?.weather || '').trim())
                    ? String(data.weather).trim()
                    : '',
                weatherTrend: String(data?.weather_trend || '').trim().slice(0, 120),
            };
        } catch (error) {
            console.warn(`[${EXT}] time marker parse failed`, error);
        }
    }
    return latest;
}

function estimateElapsedMinutesFallback(text, policy = 'auto') {
    if (policy === 'parallel') return 0;
    const source = String(text || '')
        .replace(/<!--HIBIYA_[\s\S]*?-->/g, '')
        // AI自行写出的“手机显示18:46 / 六点五十”等绝对钟点不能反向证明耗时；只按实际动作估算。
        .replace(/(?:凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)?\s*\d{1,2}[:：]\d{2}/g, '')
        .replace(/(?:凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)?\s*[零〇一二两三四五六七八九十\d]{1,3}点(?:[零〇一二两三四五六七八九十\d]{1,3}分?|半|一刻|三刻)?/g, '');

    // 只有明确写成“实际已经经过/持续了X时间”的持续量才可作为fallback；
    // “十分钟后见 / 晚上七点 / 还有20分钟”之类计划、倒计时不算。
    const durationMatches = [...source.matchAll(/(?:经过|过了|持续|用了|花了|等了|走了|练了|睡了|学了)\s*([零〇一二两三四五六七八九十百\d]{1,6})\s*(分钟|分|小时|天)/g)];
    if (durationMatches.length) {
        const last = durationMatches[durationMatches.length - 1];
        const value = /^\d+$/.test(last[1]) ? Number(last[1]) : chineseClockNumber(last[1]);
        const unit = last[2];
        const minutes = unit === '天' ? value * 1440 : unit === '小时' ? value * 60 : value;
        if (Number.isFinite(minutes)) return Math.max(0, Math.min(TIME_AUTO_MAX_MINUTES, Math.round(minutes)));
    }

    if (/睡下|入睡|一觉醒来|睡醒|第二天早/.test(source)) return 8 * 60;
    if (/训练结束|训练完成|结束训练|练球结束/.test(source)) return 90;
    if (/下课铃|一节课结束|课程结束/.test(source)) return 45;
    if (/洗完澡|淋浴结束|从浴室出来/.test(source)) return 15;
    if (/吃完(?:饭|晚饭|午饭|早餐)?|用餐结束|饭后|结账离开/.test(source)) return 30;

    // 普通对话与室内短动作按内容量估算；剧情速度只改变叙事覆盖量，不直接乘分钟。
    const visible = source.replace(/\s+/g, ' ').trim();
    if (!visible) return 0;
    const dialogueTurns = (source.match(/[「『“][^」』”]{1,240}[」』”]/g) || []).length;
    const len = visible.length;
    let minutes = len < 80 ? 1 : len < 260 ? 2 : len < 650 ? 3 : 4;
    if (dialogueTurns >= 4) minutes += 1;
    if (/换(?:了|上).{0,8}(衣|衣服|长袖|外套)|收拾桌面|整理教材|走到(?:门口|楼梯口|走廊)/.test(source)) minutes = Math.max(minutes, 2);
    return Math.max(0, Math.min(6, minutes));
}

function basketballElapsedFallback(tx, stat) {
    const startPeriod = parseQuarterIndex(tx?.start?.match?.period || '');
    const endPeriod = parseQuarterIndex(stat?.当前比赛状态?.period || '');
    const startClock = parseClockMinutes(tx?.start?.match?.clock || '');
    const endClock = parseClockMinutes(stat?.当前比赛状态?.clock || '');
    if (!Number.isFinite(startClock) || !Number.isFinite(endClock)) return null;
    let gameMinutes = 0;
    if (startPeriod === endPeriod) gameMinutes = Math.max(0, startClock - endClock);
    else if (endPeriod > startPeriod) gameMinutes = Math.max(0, startClock) + Math.max(0, endPeriod - startPeriod - 1) * 10 + Math.max(0, 10 - endClock);
    if (gameMinutes <= 0) return null;
    return Math.max(1, Math.round(gameMinutes * 1.7));
}

async function writeWorldClockWithEnvironment(targetClock, {
    reason = 'time-engine',
    elapsedMinutes = 0,
    location = '',
    forceWeatherRefresh = false,
    weatherOverride = '',
    weatherTrendOverride = '',
    recordResult = true,
    promoteTrusted = true,
    verifyReadback = true,
} = {}) {
    const target = strictWorldClock(targetClock);
    const variables = getLatestMvuData();
    if (!target || !variables?.stat_data) return false;
    const next = cloneData(variables);
    setPath(next.stat_data, '世界状态.date', target.date);
    setPath(next.stat_data, '世界状态.weekday', weekdayZhFromDate(target.date));
    setPath(next.stat_data, '世界状态.time', target.time);
    if (String(location || '').trim()) setPath(next.stat_data, '世界状态.location', String(location).trim());
    const environment = deriveNaturalEnvironment(next.stat_data, target, { elapsedMinutes, forceWeatherRefresh });
    if (SUPPORTED_WEATHER.has(String(weatherOverride || '').trim())) {
        const normalizedWeather = String(weatherOverride).trim();
        const weatherChanged = String(next.stat_data?.自然环境?.weather || '') !== normalizedWeather;
        environment.weather = normalizedWeather;
        environment.weather_since = weatherChanged
            ? `${target.date} ${target.time}`
            : String(next.stat_data?.自然环境?.weather_since || environment.weather_since);
        environment.weather_date = target.date;
        environment.weather_trend = String(weatherTrendOverride || '').trim().slice(0, 120) || '天气已按正文中的明确自然转变更新';
        environment.weather_source = weatherChanged
            ? '正文明确天气转变'
            : String(next.stat_data?.自然环境?.weather_source || '持续天气状态');
        environment.temperature_c = estimateTokyoTemperature(target, environment.weather);
    }
    for (const [key, value] of Object.entries(environment)) setPath(next.stat_data, `自然环境.${key}`, value);
    try {
        // 这是时间单写入者本身，允许建立一个新的（也可能更早的回滚）权威时刻。
        await replaceLatestMvuData(next, { bypassCommittedClock: true });
        const snapshot = worldSnapshotFromStat(next.stat_data, reason);
        // v3.10.23：replaceMvuData后仍可能被同轮较迟的MVU旧快照覆盖。
        // 先保存短期权威提交镜像：UI与下一轮逻辑立即使用它，后台持续把它重新写回MVU。
        state.timeCommittedOverride = {
            date: target.date,
            weekday: weekdayZhFromDate(target.date),
            time: target.time,
            location: String(next.stat_data?.世界状态?.location || '').trim(),
            environment: cloneData(environment),
            reason: String(reason || 'time-engine'),
            committedAt: Date.now(),
        };
        snapshot.naturalEnvironment = cloneData(environment);
        // 未授权正文锚点只能临时同步显示，不能晋升为后台可信时间。
        // 否则回滚后 environment-sync 会把它（典型为次日凌晨）再次写回来。
        if (promoteTrusted) state.lastTrustedWorldState = snapshot;
        state.timelineGuardVersion = 1;
        if (recordResult) {
            state.timeLastResult = {
                reason,
                elapsedMinutes: Math.max(0, Math.round(Number(elapsedMinutes) || 0)),
                date: target.date,
                time: target.time,
                settledAt: Date.now(),
            };
        }
        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderWorldStatus();
        renderCurrentStatus();
        renderTimeEnvironmentSummary();
        const writeRevision = ++worldClockWriteRevision;
        if (verifyReadback) scheduleWorldClockReadbackVerification(target, reason, writeRevision);
        return true;
    } catch (error) {
        console.error(`[${EXT}] world clock/environment write failed`, error);
        return false;
    }
}


function scheduleWorldClockReadbackVerification(targetClock, reason = 'time-engine', expectedRevision = worldClockWriteRevision) {
    const target = strictWorldClock(targetClock);
    if (!target) return;
    [450, 1200, 2600, 4800].forEach(delay => {
        setTimeout(async () => {
            try {
                if (expectedRevision !== worldClockWriteRevision) return;
                const latest = strictWorldClock(getRawLatestStatData()?.世界状态 || {});
                if (!latest) return;
                if (latest.epochMinutes === target.epochMinutes) return;
                // 只修复“结算后又被迟到的MVU旧值覆盖”的回退；若外部权威系统已经推进得更晚，不倒退它。
                if (latest.epochMinutes < target.epochMinutes) {
                    await writeWorldClockWithEnvironment(target, {
                        reason: `${reason}:readback-repair`,
                        elapsedMinutes: Math.max(0, target.epochMinutes - latest.epochMinutes),
                        recordResult: false,
                    });
                }
            } catch (error) {
                console.warn(`[${EXT}] world clock readback verification failed`, error);
            }
        }, delay);
    });
}

async function reconcileCommittedWorldClockOverride() {
    const override = committedClockOverride();
    if (!override || timeCommitReconcileBusy) return false;

    const rawStat = getRawLatestStatData();
    const rawClock = strictWorldClock(rawStat?.世界状态 || {});
    if (rawClock && rawClock.epochMinutes > override.epochMinutes) {
        // 另一个更晚的权威动作已经推进世界时间，旧提交镜像立即失效。
        state.timeCommittedOverride = null;
        await saveStateToMetadata();
        renderWorldStatus();
        renderCurrentStatus();
        renderTimeEnvironmentSummary();
        return true;
    }
    if (rawClock && rawClock.epochMinutes === override.epochMinutes) {
        // 不能刚看到一次相等就立即清掉：MVU同轮的迟到旧写入可能在几秒后才到。
        // 至少稳定观察一段时间，期间任何回退都会被下一次刷新重新写回。
        if (Date.now() - Number(override.committedAt || 0) >= TIME_COMMIT_STABILIZE_MS) {
            state.timeCommittedOverride = null;
            await saveStateToMetadata();
            renderWorldStatus();
            renderCurrentStatus();
            renderTimeEnvironmentSummary();
            return true;
        }
        return false;
    }

    // 防止1200ms刷新循环和旧的readback定时器同时高频写盘。
    if (Date.now() - Number(timeCommitLastRepairAt || 0) < 900) return false;
    const variables = getLatestMvuData();
    if (!variables?.stat_data) return false;

    timeCommitReconcileBusy = true;
    timeCommitLastRepairAt = Date.now();
    try {
        const next = cloneData(variables);
        setPath(next.stat_data, '世界状态.date', override.date);
        setPath(next.stat_data, '世界状态.weekday', override.weekday || weekdayZhFromDate(override.date));
        setPath(next.stat_data, '世界状态.time', override.time);
        if (String(override.location || '').trim()) {
            setPath(next.stat_data, '世界状态.location', String(override.location).trim());
        }
        if (override.environment && typeof override.environment === 'object') {
            for (const [key, value] of Object.entries(override.environment)) {
                setPath(next.stat_data, `自然环境.${key}`, cloneData(value));
            }
        }
        // 这是对同一已提交目标的镜像修复，不允许中央防回退逻辑改变目标。
        await replaceLatestMvuData(next, { bypassCommittedClock: true });
        renderWorldStatus();
        renderCurrentStatus();
        renderTimeEnvironmentSummary();
        return true;
    } catch (error) {
        console.warn(`[${EXT}] committed world clock reconcile failed`, error);
        return false;
    } finally {
        timeCommitReconcileBusy = false;
    }
}

async function syncNaturalEnvironmentToLatestMvu(reason = 'environment-sync') {
    const stat = getLatestStatData();
    const clock = strictWorldClock(stat?.世界状态 || {});
    if (!clock) return false;
    // 自然环境同步只派生环境，永远不负责“恢复/推进”世界时间。
    // 当前MVU时钟只有明确生成事务、玩家手动保存、地图/比赛等权威动作可以改变。
    const desired = deriveNaturalEnvironment(stat, clock, { elapsedMinutes: 0 });
    const current = stat?.自然环境 || {};
    const alreadySynchronized = Object.entries(desired).every(([key, value]) =>
        String(current?.[key] ?? '') === String(value ?? '')
    );
    if (alreadySynchronized) return false;
    return await writeWorldClockWithEnvironment(clock, {
        reason,
        elapsedMinutes: 0,
        recordResult: false,
        promoteTrusted: false,
        verifyReadback: false,
    });
}


function chineseClockNumber(raw) {
    const text = String(raw || '').trim();
    if (!text) return NaN;
    if (/^\d+$/.test(text)) return Number(text);
    const digit = { '零':0, '〇':0, '一':1, '二':2, '两':2, '三':3, '四':4, '五':5, '六':6, '七':7, '八':8, '九':9 };
    if (text === '十') return 10;
    if (text.includes('十')) {
        const [a, b] = text.split('十');
        const tens = a ? digit[a] : 1;
        const ones = b ? digit[b] : 0;
        if (Number.isFinite(tens) && Number.isFinite(ones)) return tens * 10 + ones;
    }
    if (text.length === 1 && Object.prototype.hasOwnProperty.call(digit, text)) return digit[text];
    let value = 0;
    for (const ch of text) {
        if (!Object.prototype.hasOwnProperty.call(digit, ch)) return NaN;
        value = value * 10 + digit[ch];
    }
    return value;
}

function narrativeClockCandidate(startClock, hour, minute, period = '', dayOffset = 0) {
    if (!startClock || !Number.isFinite(hour) || !Number.isFinite(minute) || hour < 0 || hour > 24 || minute < 0 || minute > 59) return null;
    let h = hour;
    const p = String(period || '');
    if (/凌晨/.test(p)) {
        if (h === 12) h = 0;
    } else if (/早上|上午/.test(p)) {
        if (h === 12) h = 0;
    } else if (/中午/.test(p)) {
        if (h >= 1 && h <= 10) h += 12;
    } else if (/下午|傍晚|晚上|夜里|夜间/.test(p)) {
        if (h < 12) h += 12;
    }
    const startMinuteOfDay = Number(startClock.time?.slice(0,2)) * 60 + Number(startClock.time?.slice(3,5));
    let candidateMinute = h * 60 + minute + Math.max(0, Number(dayOffset || 0)) * 1440;
    if (!p && dayOffset === 0) {
        const variants = [candidateMinute, candidateMinute + 12 * 60, candidateMinute + 24 * 60]
            .filter(v => v >= startMinuteOfDay - 2);
        if (!variants.length) return null;
        candidateMinute = Math.min(...variants);
    } else if (dayOffset === 0 && candidateMinute < startMinuteOfDay - 2) {
        candidateMinute += 24 * 60;
    }
    const delta = candidateMinute - startMinuteOfDay;
    if (!Number.isFinite(delta) || delta < 0 || delta > TIME_AUTO_MAX_MINUTES) return null;
    const target = shiftWorldClock(startClock, delta);
    return target ? { target, delta } : null;
}

function containingDialogueQuote(source, index) {
    const pairs = [ ['「','」'], ['『','』'], ['“','”'] ];
    for (const [open, close] of pairs) {
        const left = source.lastIndexOf(open, index);
        if (left < 0) continue;
        const leftClose = source.lastIndexOf(close, index);
        if (left <= leftClose) continue;
        const right = source.indexOf(close, index);
        if (right < 0) continue;
        return source.slice(left + 1, right);
    }
    // ASCII 双引号只做轻量兼容，避免把整段正文误判为引号内部。
    let quoteCount = 0;
    for (let i = 0; i < index; i++) {
        if (source[i] === '"' && source[i - 1] !== '\\') quoteCount += 1;
    }
    if (quoteCount % 2 === 1) {
        const left = source.lastIndexOf('"', index);
        const right = source.indexOf('"', index + 1);
        if (left >= 0 && right > left) return source.slice(left + 1, right);
    }
    return '';
}

function isExplicitOneOClockContext(source, index, matchText, period = '', hourToken = '', minuteToken = '') {
    const hour = chineseClockNumber(hourToken);
    if (hour !== 1) return true;

    const fullSource = String(source || '');
    const localTail = fullSource.slice(index, index + 12);
    // “一点一点 / 1点1点”会被旧正则拆成“一点一(=01:01)”，必须在分钟判定之前直接排除。
    if (/^(?:一|1)点\s*(?:一|1)点/.test(localTail)) return false;

    // “下午一点 / 一点半 / 一点十五分”等本身已经具有明确时钟语义。
    if (String(period || '').trim()) return true;
    if (String(minuteToken || '').trim() || /(半|一刻|三刻)/.test(String(matchText || ''))) return true;

    const before = fullSource.slice(Math.max(0, index - 18), index);
    const after = fullSource.slice(index + String(matchText || '').length, index + String(matchText || '').length + 18);

    // 裸“一点/1点”语义高度歧义：默认不当作钟点。只有出现明确的时钟语境才放行。
    // 正例：一点钟、现在一点了、已经到一点了、一点的时候、手机显示一点。
    // 先排除最常见的普通副词/数量词用法；即使前面碰巧有“已经/现在”，也不能被放行。
    if (/^\s*(?:也|都|不|没|点|点儿|儿|些|时间|问题|事情|感觉|变化|关系|影响|可能|需要|奇怪|麻烦|难|快|慢|累|困|饿|疼|在意|担心|清楚|明白|知道|懂)/.test(after)) return false;
    if (/(?:有|差|稍微|稍|再|更|快|慢|早|晚|多|少)\s*$/.test(before)) return false;

    if (/^\s*(?:钟|整|时(?:候)?|的时候|左右|前|后)/.test(after)) return true;
    if (/^\s*了(?:[，。！？、；;\s]|$)/.test(after)) return true;
    if (/(?:现在|此时|这时|时间)\s*(?:是|为|到了?|到)\s*$/.test(before)) return true;
    if (/(?:已经\s*)?(?:到|等到|直到)\s*$/.test(before)) return true;
    if (/(?:手机|手表|时钟|表盘|屏幕).{0,8}(?:显示|是|到了)\s*$/.test(before)) return true;
    if (/(?:看了|看一眼|瞥了).{0,8}(?:手机|手表|时间).{0,4}(?:是|显示|到了)?\s*$/.test(before)) return true;

    return false;
}

function isNarrativeTimeAnchorContext(source, index, length) {
    const before = source.slice(Math.max(0, index - TIME_ANCHOR_CONTEXT_WINDOW), index);
    const after = source.slice(index + length, index + length + TIME_ANCHOR_CONTEXT_WINDOW);
    const near = `${before}${after}`;
    const quoted = containingDialogueQuote(source, index);

    // 对话里的“晚上七点”“明天十点见”通常是未来安排，不是当前世界时刻。
    // 只有同一引号中明确说“现在/已经/都几点了”等，才允许把对话中的钟点作为当前时刻锚点。
    if (quoted && !/(现在|此刻|已经|都(?:已经)?|时间.{0,4}(?:是|到)|几点了|到点了|已经.{0,6}点)/.test(quoted)) return false;
    if (/(明天|后天|大后天|周[一二三四五六日天]|星期[一二三四五六日天]).{0,14}(见|约|集合|比赛|训练|上课|出发|来叫|吃饭)/.test(near)) return false;
    if (/(约好|约在|定在|安排在|晚饭|午饭|早餐|集合|比赛|训练).{0,10}$/.test(before) && !/(现在|已经|到了|此时|这时)/.test(near)) return false;

    // “四点半的时候，走廊……”或“手机屏幕显示六点四十六”都属于AI正在声明当前钟点。
    // v3.10.9：这些高置信度“正文当前时刻”必须用于正文/面板一致性；若跨越过大则标记未授权并允许重生成回滚。
    if (/^\s*(?:的时候|时(?:候)?|那会儿|那时候)/.test(after)) return true;
    if (/(?:手机|屏幕|手表|表盘|时钟).{0,12}(?:显示|亮起|是|到了)|(?:看了|看一眼|瞥了).{0,8}(?:手机|手表|时间)/.test(near)) return true;
    return /(现在|此时|这时|已经|时间|钟|到了?|直到|一直到|等到|待到|坐到|睡到|醒来|转眼|不知不觉|还差|过去了|之后)/.test(near);
}

function extractNarrativeTimeAnchors(text, startClock) {
    const source = String(text || '').replace(/<!--HIBIYA_[\s\S]*?-->/g, '');
    if (!startClock || !source) return [];
    const candidates = [];
    const push = (candidate, raw, index) => {
        if (!candidate || candidate.delta < 0) return;
        candidates.push({ ...candidate, raw: String(raw || '').slice(0, 80), index: Number(index || 0) });
    };

    // 明确相对跳时：三小时后 / 过了180分钟 / 两天后。引号内“3小时后见”只是未来安排，不算当前时刻。
    const relRe = /(过了|经过了?|转眼(?:间)?|不知不觉(?:间)?|又过了)?\s*([零〇一二两三四五六七八九十百\d]{1,6})\s*(分钟|分|小时|天)\s*(?:后|以后|过去|过去了)?/g;
    let m;
    while ((m = relRe.exec(source))) {
        const quoted = containingDialogueQuote(source, m.index);
        if (quoted && !/(已经|现在|过去了|过了|转眼|不知不觉)/.test(quoted)) continue;
        const value = chineseClockNumber(m[2]);
        if (!Number.isFinite(value) || value <= 0) continue;
        const minutes = m[3] === '天' ? value * 1440 : m[3] === '小时' ? value * 60 : value;
        if (!/(后|以后|过去|过了|经过|转眼|不知不觉)/.test(m[0])) continue;
        const target = shiftWorldClock(startClock, minutes);
        if (target) push({ target, delta: minutes }, m[0], m.index);
    }

    const arabicRe = /(凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)?\s*(\d{1,2})[:：](\d{2})/g;
    while ((m = arabicRe.exec(source))) {
        if (!isNarrativeTimeAnchorContext(source, m.index, m[0].length)) continue;
        const context = source.slice(Math.max(0, m.index - 18), m.index + m[0].length + 18);
        const dayOffset = /(第二天|次日|翌日)/.test(context) ? 1 : 0;
        push(narrativeClockCandidate(startClock, Number(m[2]), Number(m[3]), m[1] || '', dayOffset), m[0], m.index);
    }

    const cnRe = /(凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)?\s*([零〇一二两三四五六七八九十\d]{1,3})点(?:([零〇一二两三四五六七八九十\d]{1,3})分?|半|一刻|三刻)?/g;
    while ((m = cnRe.exec(source))) {
        // v3.10.13：裸“一点/1点”必须有明确时钟语境。
        // 防止“有一点 / 一点也不 / 一点时间 / 差一点 / 一点一点”等普通语义被解释成01:00，
        // 从而在晚间错误跳到次日凌晨一点。
        if (!isExplicitOneOClockContext(source, m.index, m[0], m[1] || '', m[2] || '', m[3] || '')) continue;
        let contextOk = isNarrativeTimeAnchorContext(source, m.index, m[0].length);
        // “凌晨一点，门外响了一声。”这类带明确时段词、位于旁白且后接叙事标点的表达，
        // 本身就足够说明当前叙事时刻；但对白内未来约定和“约在/定在/安排在”仍不放行。
        if (!contextOk && m[1]) {
            const quoted = containingDialogueQuote(source, m.index);
            const before = source.slice(Math.max(0, m.index - 18), m.index);
            const after = source.slice(m.index + m[0].length, m.index + m[0].length + 10);
            const planned = /(约好|约在|定在|安排在|计划|预计|明天|后天|周[一二三四五六日天]|星期[一二三四五六日天])/.test(before);
            if (!quoted && !planned && /^\s*[，,。]/.test(after)) contextOk = true;
        }
        if (!contextOk) continue;
        if (/^\s*(?:还)?差/.test(source.slice(m.index + m[0].length, m.index + m[0].length + 8))) continue;
        let minute = 0;
        if (m[3]) minute = chineseClockNumber(m[3]);
        else if (/半/.test(m[0])) minute = 30;
        else if (/三刻/.test(m[0])) minute = 45;
        else if (/一刻/.test(m[0])) minute = 15;
        const hour = chineseClockNumber(m[2]);
        const context = source.slice(Math.max(0, m.index - 18), m.index + m[0].length + 18);
        const dayOffset = /(第二天|次日|翌日)/.test(context) ? 1 : 0;
        push(narrativeClockCandidate(startClock, hour, minute, m[1] || '', dayOffset), m[0], m.index);
    }

    const beforeHourRe = /(凌晨|早上|上午|中午|下午|傍晚|晚上|夜里|夜间)?\s*([零〇一二两三四五六七八九十\d]{1,3})点(?:还)?差\s*([零〇一二两三四五六七八九十\d]{1,3})\s*分钟/g;
    while ((m = beforeHourRe.exec(source))) {
        if (!isNarrativeTimeAnchorContext(source, m.index, m[0].length)) continue;
        const hour = chineseClockNumber(m[2]);
        const diff = chineseClockNumber(m[3]);
        const onHour = narrativeClockCandidate(startClock, hour, 0, m[1] || '', 0);
        if (!onHour || !Number.isFinite(diff)) continue;
        const delta = onHour.delta - diff;
        if (delta < 0) continue;
        const target = shiftWorldClock(startClock, delta);
        if (target) push({ target, delta }, m[0], m.index);
    }

    const unique = new Map();
    for (const item of candidates) {
        const key = `${item.index}|${item.target?.date || ''}|${item.target?.time || ''}`;
        if (!unique.has(key)) unique.set(key, item);
    }
    return [...unique.values()].sort((a, b) => (a.index - b.index) || (a.delta - b.delta));
}

function extractNarrativeTimeAnchor(text, startClock) {
    const anchors = extractNarrativeTimeAnchors(text, startClock);
    return anchors.length ? anchors[anchors.length - 1] : null;
}

function userExplicitlyAuthorizedTimeSkip(tx) {
    const text = String(tx?.userText || '');
    if (!text) return false;
    return /(快进|推进到|跳到|直接到|等到|一直等到|待到|坐到|睡到|休息到|训练到|看到.*结束|等.*回来|\d+\s*(分钟|分|小时|天)\s*(后|以后)|[零〇一二两三四五六七八九十]+\s*(分钟|分|小时|天)\s*(后|以后)|第二天|次日|翌日)/.test(text);
}

function automaticAdvanceCap(tx, currentStat, latestText = '') {
    if (userExplicitlyAuthorizedTimeSkip(tx)) return TIME_AUTO_MAX_MINUTES;

    // v3.10.7：长耗时权限只来自“本轮玩家明确行动”或仍在生效的持续场景目标，
    // 绝不再从 current_scene 摘要推断。current_scene 可能因为变量更新延迟而陈旧，
    // 例如已经和千夏聊天了却仍写着“整理房间”；若拿它授权，会把错误的49分钟等大跨度结算放行。
    const user = String(tx?.userText || '');
    const sceneGoal = (state.sceneActive && ['auto_scene','auto_close'].includes(String(tx?.policy || '')))
        ? String(state.sceneGoal || '')
        : '';
    const authorized = `${user}\n${sceneGoal}`;
    const output = String(latestText || '').replace(/<!--HIBIYA_[\s\S]*?-->/g, '');

    // 只有“玩家已选该长行动”并且本轮正文确实推进/完成它，才给出相应大跨度上限。
    // 单纯身处某场景、聊天中提到未来钟点、旧current_scene仍残留旧动作，都不能获得长耗时授权。
    if (/(睡觉|入睡|睡下|上床休息|睡眠)/.test(authorized) && /(睡下|入睡|睡着|醒来|一觉|第二天)/.test(output)) return 12 * 60;
    if (/(篮球训练|社团训练|开始训练|继续训练|练球)/.test(authorized) && /(训练结束|训练完成|结束训练|完整训练|对抗结束|练球结束)/.test(output)) return 180;
    if (/(电影|观影|看电影)/.test(authorized) && /(散场|片尾|影片结束|电影结束|放映结束)/.test(output)) return 180;
    if (/(上课|课堂|课程|听课)/.test(authorized) && /(下课铃|下课了|课程结束|一节课结束)/.test(output)) return 60;
    if (/(吃饭|用餐|晚饭|午饭|早餐)/.test(authorized) && /(开始吃|动筷|吃了几口|吃着|坐下.{0,10}(?:吃|用餐)|吃完|用餐结束|饭后|结账离开)/.test(output)) return 90;
    if (/(洗澡|洗.{0,2}澡|淋浴)/.test(authorized) && /(洗完|淋浴结束|从浴室出来|擦干身体)/.test(output)) return 45;
    if (/(整理.{0,4}房间|收拾.{0,4}房间|打扫|做家务|收拾.{0,4}行李|整理.{0,4}行李)/.test(authorized)
        && /(整理完|收拾完|打扫完|归置完|箱子.{0,10}(?:空了|收好)|房间.{0,10}(?:整理好|收拾好))/.test(output)) return 60;
    if (/(写作业|做作业|学习|复习|自习)/.test(authorized) && /(做完作业|写完作业|复习结束|自习结束|学习告一段落)/.test(output)) return 180;

    // 地图移动使用 external_fixed 两阶段事务，不应在这里依赖“前往/通勤”文字自行放宽。
    // 普通对话/自由行动默认最多允许一个完整短场景的自然耗时。
    return TIME_UNAUTHORIZED_JUMP_DEFAULT_CAP;
}

function detectUnauthorizedNarrativeTimeJump(tx, marker, currentStat, latestText) {
    if (!tx || ['explicit_target', 'external_fixed', 'basketball_clock', 'parallel'].includes(tx.policy)) return null;
    if ((state.heroinePerspectiveMode || 'protagonist') === 'control') return null;
    const startClock = strictWorldClock(tx?.start?.world || {});
    if (!startClock) return null;

    const cap = automaticAdvanceCap(tx, currentStat, latestText);
    const assistantAnchors = extractNarrativeTimeAnchors(latestText, startClock);
    const unsupportedAssistantAnchor = assistantAnchors.find(anchor => anchor.delta > cap) || null;
    const markerOverflow = Number.isFinite(marker?.elapsedMinutes) && marker.elapsedMinutes > cap;
    const markerTarget = marker?.targetDate && marker?.targetTime
        ? strictWorldClock({ date: marker.targetDate, time: marker.targetTime })
        : null;
    const markerTargetDelta = markerTarget ? markerTarget.epochMinutes - startClock.epochMinutes : null;
    const unsupportedMarkerTarget = Number.isFinite(markerTargetDelta) && markerTargetDelta > cap && !userExplicitlyAuthorizedTimeSkip(tx);

    if (!unsupportedAssistantAnchor && !markerOverflow && !unsupportedMarkerTarget) return null;

    return {
        start: startClock,
        cap,
        assistantAnchor: unsupportedAssistantAnchor,
        markerElapsedMinutes: Number.isFinite(marker?.elapsedMinutes) ? marker.elapsedMinutes : null,
        markerTarget,
        markerTargetDelta,
        hasNarrativeAnchor: assistantAnchors.length > 0,
        kind: unsupportedAssistantAnchor ? 'assistant-clock' : unsupportedMarkerTarget ? 'marker-target' : 'marker-overflow',
    };
}
function resolveTimeSettlement(tx, marker, currentStat, latestText) {
    const startClock = strictWorldClock(tx?.start?.world || {});
    if (!startClock) return null;
    const sourceMinimumElapsed = minimumElapsedMinutesForDirectorSource(tx);
    const currentClock = strictWorldClock(currentStat?.世界状态 || {});
    const existingDelta = currentClock ? worldClockDifferenceMinutes(startClock, currentClock) : null;

    if (tx.policy === 'parallel') {
        return { target: startClock, elapsedMinutes: 0, reason: `parallel:${tx.source}` };
    }

    // 1) 导演/地图等事务显式写入的目标是权威目标。
    let txTarget = tx.targetDate && tx.targetTime
        ? strictWorldClock({ date: tx.targetDate, time: tx.targetTime })
        : null;
    if (txTarget && txTarget.epochMinutes < startClock.epochMinutes) txTarget = null;
    if (txTarget) {
        return {
            target: txTarget,
            elapsedMinutes: txTarget.epochMinutes - startClock.epochMinutes,
            reason: `explicit:${tx.source}`,
        };
    }

    // 2) 玩家明确要求的绝对目标仍然拥有最高授权。
    // AI自行填写的target_time本身不构成授权；但如果玩家明确说“等到/推进到X点”，可用marker补足机器可读目标。
    const userAuthorizedSkip = userExplicitlyAuthorizedTimeSkip(tx);
    if (userAuthorizedSkip) {
        const userAnchor = extractNarrativeTimeAnchor(String(tx?.userText || ''), startClock);
        let authorizedTarget = userAnchor?.target || null;
        if (!authorizedTarget && marker?.targetDate && marker?.targetTime) {
            const candidate = strictWorldClock({ date: marker.targetDate, time: marker.targetTime });
            if (candidate && candidate.epochMinutes >= startClock.epochMinutes) authorizedTarget = candidate;
        }
        if (authorizedTarget) {
            return {
                target: authorizedTarget,
                elapsedMinutes: authorizedTarget.epochMinutes - startClock.epochMinutes,
                reason: `player-authorized-target:${tx.source}`,
            };
        }
    }

    // 3) 正文中明确声明“当前就是几点”的高置信度时刻必须与面板一致。
    // 例如“手机上是六点二十九”“现在18:29”“四点半的时候，走廊响起脚步声”。
    // 这里仅处理没有触发未授权异常的短自然推进；大跨度会在settlePendingTimeTransaction里先走provisional同步+回滚保护。
    const narrativeAnchor = extractNarrativeTimeAnchor(latestText, startClock);
    if (narrativeAnchor?.target) {
        return {
            target: narrativeAnchor.target,
            elapsedMinutes: narrativeAnchor.delta,
            reason: `narrative-current-anchor:${tx.source}`,
        };
    }

    // 4) 兼容旧MVU：仅在它已经自然向前推进、且没有超过本轮可解释上限时接受，避免另一套更新器把旧时钟/离谱时钟重新注入。
    const cap = automaticAdvanceCap(tx, currentStat, latestText);
    if (existingDelta !== null && existingDelta > 0 && existingDelta <= cap) {
        return {
            target: currentClock,
            elapsedMinutes: existingDelta,
            reason: `compat-mvu:${tx.source}`,
        };
    }

    // 5) 普通生成以“实际动作耗时”为准。AI隐藏marker只能在合理上限内提供建议，不能自行创造长时间。
    const fallback = Math.max(sourceMinimumElapsed, estimateElapsedMinutesFallback(latestText, tx.policy));
    const shortEnvelope = Math.max(sourceMinimumElapsed, Math.min(cap, fallback + 2));
    let elapsedMinutes = Number.isFinite(marker?.elapsedMinutes)
        ? Math.max(0, Math.round(marker.elapsedMinutes))
        : fallback;

    if (!userAuthorizedSkip && cap <= TIME_UNAUTHORIZED_JUMP_DEFAULT_CAP) elapsedMinutes = Math.min(elapsedMinutes, shortEnvelope);
    elapsedMinutes = Math.max(sourceMinimumElapsed, Math.min(cap, elapsedMinutes));

    const target = shiftWorldClock(startClock, elapsedMinutes);
    return target ? {
        target,
        elapsedMinutes,
        reason: marker ? `bounded-marker:${tx.source}` : `content-estimate:${tx.source}`,
    } : null;
}
async function settlePendingTimeTransaction() {
    if (!state.timeEngineEnabled || timeSettlementBusy) return false;
    const latest = getLatestAssistantNarrativeMessage();
    if (!latest?.text) return false;
    const tx = state.timePendingTransaction;
    // 没有在玩家消息/生成开始时建立的事务，就没有时间推进授权。
    // 禁止初始化、刷新、插件重载或环境重算拿旧回复做 fallback 结算。
    if (!tx) return false;
    if (tx.policy === 'external_fixed') return false;
    const latestAssistantSignature = basketballLedgerEventSignature(`assistant:${latest.index}:${latest.text}`);
    if (tx.start?.assistantSignature && tx.start.assistantSignature === latestAssistantSignature) return false;
    const marker = parseTimeMarker(latest.text);
    const signature = basketballLedgerEventSignature(`time:${latest.index}:${marker?.raw || latest.text}`);
    state.timeProcessedEvents = Array.isArray(state.timeProcessedEvents) ? state.timeProcessedEvents : [];
    if (state.timeProcessedEvents.includes(signature)) return false;
    const currentStat = getLatestStatData() || {};
    timeSettlementBusy = true;
    try {
        const anomaly = detectUnauthorizedNarrativeTimeJump(tx, marker, currentStat, latest.text);

        // v3.10.9：必须同时满足两件事：
        // 1) 玩家时间主权：AI不能因为自己写了一个更晚钟点就获得跳时权限；
        // 2) 正文/面板一致：既然可见正文已经明确声明“当前是18:29”，面板不能仍停在18:06。
        // 若正文有高置信度当前时刻锚点且越过可解释上限，先临时同步到正文最后一个当前时刻；
        // 标记为未授权跳时。玩家重生成/换候选时自动回滚；继续发新消息则视为接受已显示正文。
        // 若只有离谱marker、正文没有当前时刻锚点，则仍按真实动作短耗时纠正，不让隐藏数据单独拖动时钟。
        if (anomaly && !userExplicitlyAuthorizedTimeSkip(tx)) {
            const startClock = anomaly.start;
            const allAnchors = extractNarrativeTimeAnchors(latest.text, startClock);
            const finalAnchor = allAnchors.length ? allAnchors[allAnchors.length - 1] : null;

            if (finalAnchor?.target) {
                const ok = await writeWorldClockWithEnvironment(finalAnchor.target, {
                    reason: `time-anomaly-provisional-sync:${tx.source}`,
                    elapsedMinutes: finalAnchor.delta,
                    weatherOverride: marker?.weather || '',
                    weatherTrendOverride: marker?.weatherTrend || '',
                    promoteTrusted: false,
                    verifyReadback: false,
                });
                if (!ok) return false;

                state.timeAnomaly = {
                    active: true,
                    provisional: true,
                    messageIndex: latest.index,
                    messageSignature: latestAssistantSignature,
                    rollbackWorld: cloneData(startClock),
                    startDate: startClock.date,
                    startTime: startClock.time,
                    targetDate: finalAnchor.target.date,
                    targetTime: finalAnchor.target.time,
                    elapsedMinutes: finalAnchor.delta,
                    finalDate: finalAnchor.target.date,
                    finalTime: finalAnchor.target.time,
                    finalElapsedMinutes: finalAnchor.delta,
                    allowedMinutes: anomaly.cap,
                    anchor: anomaly.assistantAnchor?.raw || '',
                    finalAnchor: finalAnchor.raw || '',
                    detectedAt: Date.now(),
                };
                state.timeProcessedEvents.push(signature);
                state.timeProcessedEvents = state.timeProcessedEvents.slice(-120);
                state.timePendingTransaction = null;
                await saveStateToMetadata();
                await applyPersistentPrompt();
                renderTimeEnvironmentSummary();
                notify(`⚠ 正文当前时刻已从 ${startClock.time} 写到 ${finalAnchor.target.time}，超过本轮自然耗时上限。为避免正文/面板分裂，世界时钟已临时同步；重生成/换候选会自动回滚到 ${startClock.time}，继续发送新消息则视为接受本轮。`, 'warning');
                return true;
            }

            const sourceMinimum = minimumElapsedMinutesForDirectorSource(tx);
            const recoveredElapsed = Math.max(
                sourceMinimum,
                Math.min(anomaly.cap, estimateElapsedMinutesFallback(latest.text, tx.policy))
            );
            const recoveredTarget = shiftWorldClock(startClock, recoveredElapsed);
            if (recoveredTarget) {
                const ok = await writeWorldClockWithEnvironment(recoveredTarget, {
                    reason: `unauthorized-marker-corrected:${tx.source}`,
                    elapsedMinutes: recoveredElapsed,
                    weatherOverride: marker?.weather || '',
                    weatherTrendOverride: marker?.weatherTrend || '',
                });
                if (!ok) return false;
                state.timeLastCorrection = {
                    kind: anomaly.kind,
                    reportedMinutes: anomaly.markerElapsedMinutes,
                    assistantAnchor: '',
                    appliedMinutes: recoveredElapsed,
                    startTime: startClock.time,
                    finalTime: recoveredTarget.time,
                    correctedAt: Date.now(),
                };
                state.timeProcessedEvents.push(signature);
                state.timeProcessedEvents = state.timeProcessedEvents.slice(-120);
                state.timePendingTransaction = null;
                state.timeAnomaly = null;
                await saveStateToMetadata();
                await applyPersistentPrompt();
                renderTimeEnvironmentSummary();
                console.warn(`[${EXT}] corrected unsupported hidden time marker`, anomaly);
                return true;
            }
        }

        const resolved = resolveTimeSettlement(tx, marker, currentStat, latest.text);
        if (!resolved?.target) return false;
        const ok = await writeWorldClockWithEnvironment(resolved.target, {
            reason: resolved.reason,
            elapsedMinutes: resolved.elapsedMinutes,
            weatherOverride: marker?.weather || '',
            weatherTrendOverride: marker?.weatherTrend || '',
        });
        if (!ok) return false;
        state.timeProcessedEvents.push(signature);
        state.timeProcessedEvents = state.timeProcessedEvents.slice(-120);
        state.timePendingTransaction = null;
        state.timeAnomaly = null;
        if (state.timeLastResult) state.timeLastResult.basis = marker?.basis || (marker ? 'marker' : 'conservative-fallback');
        await saveStateToMetadata();
        renderTimeEnvironmentSummary();
        return true;
    } finally {
        timeSettlementBusy = false;
    }
}

async function completeExternalTimeTransaction(targetClock, { reason = 'external-fixed', location = '', elapsedMinutes = 0 } = {}) {
    const tx = state.timePendingTransaction;
    const ok = await writeWorldClockWithEnvironment(targetClock, { reason, location, elapsedMinutes });
    if (!ok) return false;
    state.timeAnomaly = null;
    renderTimeEnvironmentSummary();
    if (tx?.id) {
        const signature = basketballLedgerEventSignature(`time-external:${tx.id}:${targetClock.date}:${targetClock.time}`);
        state.timeProcessedEvents = Array.isArray(state.timeProcessedEvents) ? state.timeProcessedEvents : [];
        if (!state.timeProcessedEvents.includes(signature)) state.timeProcessedEvents.push(signature);
        state.timeProcessedEvents = state.timeProcessedEvents.slice(-120);
    }
    state.timePendingTransaction = null;
    await saveStateToMetadata();
    return true;
}


async function rollbackProvisionalTimeAnomaly(reason = 'regenerate') {
    const anomaly = state.timeAnomaly;
    if (!anomaly?.active) return false;
    // marker-only异常没有改动世界时钟，只需清除诊断即可。
    if (!anomaly.provisional) {
        state.timeAnomaly = null;
        state.timePendingTransaction = null;
        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderTimeEnvironmentSummary();
        return true;
    }
    const rollback = strictWorldClock(anomaly.rollbackWorld || {});
    if (!rollback) {
        state.timeAnomaly = null;
        await saveStateToMetadata();
        return false;
    }
    state.timeAnomaly = null;
    state.timePendingTransaction = null;
    const ok = await writeWorldClockWithEnvironment(rollback, {
        reason: `time-anomaly-rollback:${reason}`,
        elapsedMinutes: 0,
        recordResult: false,
    });
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTimeEnvironmentSummary();
    if (ok) notify(`↩ 已回滚异常回复时间：恢复到 ${rollback.date} ${rollback.time}。`, 'info');
    return ok;
}

async function acceptProvisionalTimeAnomaly() {
    const anomaly = state.timeAnomaly;
    if (!anomaly?.active) return false;
    const accepted = strictWorldClock(getLatestStatData()?.世界状态 || {});
    state.timeAnomaly = null;
    if (accepted) {
        const stat = getLatestStatData() || {};
        state.lastTrustedWorldState = worldSnapshotFromStat(stat, 'accepted-provisional-time');
        worldClockWriteRevision += 1;
    }
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTimeEnvironmentSummary();
    return true;
}

function renderTimeEnvironmentSummary() {
    const stat = getLatestStatData() || {};
    const env = stat?.自然环境 || {};
    const summary = document.getElementById('hibiya-environment-summary');
    if (summary) {
        summary.innerHTML = `
            <strong>${esc(env.season || '季节待同步')} · ${esc(env.weather || '天气待同步')}</strong>
            <span>${esc(env.temperature_c ? `${env.temperature_c}°C` : '温度待同步')} · ${esc(env.daylight_phase || '天色待同步')}</span>
            <small>日出 ${esc(env.sunrise || '--:--')} · 日落 ${esc(env.sunset || '--:--')} · ${esc(env.season_phase || '')}</small>`;
    }
    const diagnostic = document.getElementById('hibiya-time-diagnostic');
    if (diagnostic) {
        const anomaly = state.timeAnomaly;
        const last = state.timeLastResult;
        const correction = state.timeLastCorrection;
        const actualClock = strictWorldClock(stat?.世界状态 || {});
        const rawClock = strictWorldClock(getRawLatestStatData()?.世界状态 || {});
        const committed = committedClockOverride();
        const rawBehindCommitted = committed && (!rawClock || rawClock.epochMinutes < committed.epochMinutes);
        const lastMismatch = last && actualClock && (String(last.date) !== String(actualClock.date) || String(last.time) !== String(actualClock.time));
        diagnostic.textContent = anomaly?.active
            ? anomaly.provisional
                ? `⚠ 未授权时间跃迁：正文已写到 ${anomaly.finalTime || anomaly.targetTime || '--:--'}，世界时钟已临时同步。重生成/换候选回滚至 ${anomaly.startTime || '--:--'}；继续发送新消息则接受本轮。`
                : `⚠ 时间异常：等待校正`
            : rawBehindCommitted
                ? `时间结算：权威时间 ${committed.date} ${committed.time} · MVU镜像暂为 ${rawClock?.date || '--'} ${rawClock?.time || '--:--'} · 正在写回同步`
                : correction && Number(correction.correctedAt || 0) > Date.now() - 2 * 60 * 1000
                    ? `时间结算：已纠正隐藏时间标记 · +${correction.appliedMinutes || 0}分 · ${actualClock?.date || last?.date || ''} ${actualClock?.time || correction.finalTime || last?.time || ''}`
                    : lastMismatch
                        ? `时间结算：已提交 ${last.date} ${last.time}，当前有效时钟为 ${actualClock.date} ${actualClock.time} · 正在自动校验`
                    : last
                        ? `时间结算：+${last.elapsedMinutes || 0}分 · ${last.date} ${last.time}`
                        : '时间结算：等待首轮';
    }
}

// ============================================================
// 人物图鉴多图相册
// 第1页 = 现有封面图 + 人物资料
// 第2页以后 = 纯图片浏览
// ============================================================

function galleryEscapeRegex(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getGalleryStemFromUrl(url) {
    try {
        const parsed = new URL(url, window.location.href);
        const filename = decodeURIComponent(parsed.pathname.split('/').pop() || '');
        return filename.replace(/\.(png|jpe?g|webp)$/i, '');
    } catch {
        const filename = String(url || '').split('/').pop() || '';
        return filename.replace(/\.(png|jpe?g|webp)(\?.*)?$/i, '');
    }
}

function getGalleryFilenameFromUrl(url) {
    try {
        const parsed = new URL(url, window.location.href);
        return decodeURIComponent(parsed.pathname.split('/').pop() || '');
    } catch {
        return decodeURIComponent(
            (String(url || '').split('/').pop() || '').split('?')[0]
        );
    }
}

function stripGalleryVersion(url) {
    return String(url || '').split('?')[0];
}

function clearCharacterCoverCache() {
    galleryCoverIndexCache = null;
    galleryCoverIndexFetchedAt = 0;
}

function encodeGalleryRelativePath(path) {
    return String(path || '')
        .split('/')
        .filter(Boolean)
        .map(part => encodeURIComponent(part))
        .join('/');
}

function galleryRawUrl(relativePath, version = '') {
    const encoded = encodeGalleryRelativePath(relativePath);
    const suffix = version ? `?v=${encodeURIComponent(version)}` : '';
    return `${GALLERY_RAW_BASE}${encoded}${suffix}`;
}

function galleryCdnUrl(relativePath, version = '') {
    const encoded = encodeGalleryRelativePath(relativePath);
    const suffix = version ? `?v=${encodeURIComponent(version)}` : '';
    return `${GALLERY_CDN_BASE}${encoded}${suffix}`;
}

function normalizeGalleryTreeEntries(entries) {
    if (!Array.isArray(entries)) return [];
    const prefix = `${GALLERY_REPO.folder}/`;
    const seen = new Set();

    return entries
        .map(item => ({
            path: String(item?.path || ''),
            sha: String(item?.sha || ''),
        }))
        .filter(item => {
            if (!item.path.startsWith(prefix) || seen.has(item.path)) return false;
            seen.add(item.path);
            return true;
        });
}

function buildBuiltinGalleryTree() {
    const rows = GALLERY_FALLBACK_COVERS.map(name => ({
        path: `${GALLERY_REPO.folder}/${name}`,
        sha: '',
    }));

    Object.entries(GALLERY_FALLBACK_ALBUMS).forEach(([stem, names]) => {
        (Array.isArray(names) ? names : []).forEach(name => {
            rows.push({
                path: `${GALLERY_REPO.folder}/albums/${stem}/${name}`,
                sha: '',
            });
        });
    });

    return normalizeGalleryTreeEntries(rows);
}

function readPersistedGalleryTree() {
    try {
        const raw = window.localStorage?.getItem(GALLERY_TREE_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return normalizeGalleryTreeEntries(parsed?.entries);
    } catch (error) {
        console.warn(`[${EXT}] read persisted gallery index failed`, error);
        return [];
    }
}

function persistGalleryTree(entries) {
    try {
        window.localStorage?.setItem(
            GALLERY_TREE_STORAGE_KEY,
            JSON.stringify({
                savedAt: Date.now(),
                entries: normalizeGalleryTreeEntries(entries),
            })
        );
    } catch (error) {
        console.warn(`[${EXT}] persist gallery index failed`, error);
    }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
    const controller = typeof AbortController !== 'undefined'
        ? new AbortController()
        : null;
    const timer = controller
        ? setTimeout(() => controller.abort(), timeoutMs)
        : null;

    try {
        return await fetch(url, {
            ...options,
            ...(controller ? { signal: controller.signal } : {}),
        });
    } finally {
        if (timer) clearTimeout(timer);
    }
}

async function fetchGalleryRepoTree(force = false) {
    const now = Date.now();
    const fresh =
        galleryRepoTreeCache &&
        galleryRepoTreeFetchedAt &&
        (now - galleryRepoTreeFetchedAt) < GALLERY_TREE_CACHE_TTL;

    if (fresh && !force) return galleryRepoTreeCache;
    if (galleryRepoTreePromise && !force) return galleryRepoTreePromise;

    // API 近期失败时不在移动端反复撞限额，直接用上次成功索引/内置快照。
    if (!force && now < galleryGithubApiCooldownUntil) {
        const cached = galleryRepoTreeCache || readPersistedGalleryTree();
        if (cached?.length) {
            galleryRepoTreeCache = cached;
            galleryRepoTreeFetchedAt = now;
            return cached;
        }
        const fallback = buildBuiltinGalleryTree();
        galleryRepoTreeCache = fallback;
        galleryRepoTreeFetchedAt = now;
        return fallback;
    }

    galleryRepoTreePromise = (async () => {
        try {
            // 先解析 branch -> commit，再一次性取完整 tree。两次请求替代旧版“每个人物一个目录请求”。
            const branchApi =
                `https://api.github.com/repos/${GALLERY_REPO.owner}/${GALLERY_REPO.repo}/branches/${encodeURIComponent(GALLERY_REPO.branch)}`;

            const branchResponse = await fetchWithTimeout(branchApi, {
                method: 'GET',
                headers: { 'Accept': 'application/vnd.github+json' },
                cache: 'no-store',
            });

            if (!branchResponse.ok) {
                throw new Error(`GitHub分支读取失败：HTTP ${branchResponse.status}`);
            }

            const branchPayload = await branchResponse.json();
            const commitSha = String(branchPayload?.commit?.sha || '');
            if (!commitSha) throw new Error('GitHub分支返回缺少commit SHA');

            const treeApi =
                `https://api.github.com/repos/${GALLERY_REPO.owner}/${GALLERY_REPO.repo}/git/trees/${encodeURIComponent(commitSha)}?recursive=1`;

            const treeResponse = await fetchWithTimeout(treeApi, {
                method: 'GET',
                headers: { 'Accept': 'application/vnd.github+json' },
                cache: 'no-store',
            });

            if (!treeResponse.ok) {
                throw new Error(`GitHub图库索引读取失败：HTTP ${treeResponse.status}`);
            }

            const treePayload = await treeResponse.json();
            if (!Array.isArray(treePayload?.tree)) {
                throw new Error('GitHub图库索引返回格式异常');
            }

            const entries = normalizeGalleryTreeEntries(
                treePayload.tree
                    .filter(item => item?.type === 'blob')
                    .map(item => ({ path: item.path, sha: item.sha || '' }))
            );

            if (!entries.length) {
                throw new Error('GitHub图库索引为空');
            }

            galleryRepoTreeCache = entries;
            galleryRepoTreeFetchedAt = Date.now();
            galleryGithubApiCooldownUntil = 0;
            persistGalleryTree(entries);
            return entries;
        } catch (error) {
            galleryGithubApiCooldownUntil = Date.now() + GALLERY_API_FAILURE_COOLDOWN;
            console.warn(`[${EXT}] live GitHub gallery index unavailable; using fallback`, error);

            const persisted = readPersistedGalleryTree();
            if (persisted.length) {
                galleryRepoTreeCache = persisted;
                galleryRepoTreeFetchedAt = Date.now();
                return persisted;
            }

            const fallback = buildBuiltinGalleryTree();
            galleryRepoTreeCache = fallback;
            galleryRepoTreeFetchedAt = Date.now();
            return fallback;
        } finally {
            galleryRepoTreePromise = null;
        }
    })();

    return galleryRepoTreePromise;
}

async function fetchCharacterCoverIndex(force = false) {
    const fresh =
        galleryCoverIndexCache &&
        galleryCoverIndexFetchedAt &&
        (Date.now() - galleryCoverIndexFetchedAt) < GALLERY_COVER_CACHE_TTL;

    if (fresh && !force) return galleryCoverIndexCache;

    const entries = await fetchGalleryRepoTree(force);
    const prefix = `${GALLERY_REPO.folder}/`;
    const imagePattern = /\.(png|jpe?g|webp)$/i;
    const index = new Map();

    entries.forEach(item => {
        if (
            item.path.startsWith(prefix) &&
            !item.path.slice(prefix.length).includes('/') &&
            imagePattern.test(item.path)
        ) {
            const name = item.path.slice(prefix.length);
            index.set(name, { name, sha: item.sha || '' });
        }
    });

    // 即使 live API 完全不可用，固定封面文件也必须能刷新。
    GALLERY_FALLBACK_COVERS.forEach(name => {
        if (!index.has(name)) index.set(name, { name, sha: '' });
    });

    galleryCoverIndexCache = index;
    galleryCoverIndexFetchedAt = Date.now();
    return index;
}

function setGalleryImageSource(img, primaryUrl, fallbackUrl = '') {
    if (!img || !primaryUrl) return;

    img.dataset.hibiyaFallbackTried = '0';
    img.dataset.hibiyaFallbackUrl = fallbackUrl || '';

    img.onerror = () => {
        if (
            img.dataset.hibiyaFallbackTried === '1' ||
            !img.dataset.hibiyaFallbackUrl
        ) return;

        img.dataset.hibiyaFallbackTried = '1';
        img.src = img.dataset.hibiyaFallbackUrl;
    };

    img.src = primaryUrl;
}

function applyCharacterCoverUrl(card, url, fallbackUrl = '') {
    const state = card?._hibiyaGallery;
    if (!card || !state || !url) return;

    state.coverUrl = url;
    state.coverFallbackUrl = fallbackUrl || '';

    if (Array.isArray(state.images) && state.images.length) {
        state.images[0] = {
            ...state.images[0],
            name: state.coverFilename,
            url,
            fallbackUrl: state.coverFallbackUrl,
            cover: true,
        };
    }

    card.querySelectorAll('.stx-book-thumb img, .stx-book-art img, .hibiya-gallery-thumb.is-cover img')
        .forEach(img => {
            const currentFilename = getGalleryFilenameFromUrl(img.getAttribute('src') || '');
            if (currentFilename === state.coverFilename) {
                setGalleryImageSource(img, url, state.coverFallbackUrl);
            }
        });
}

async function refreshCharacterCoverForCard(card, force = false) {
    const state = card?._hibiyaGallery;
    if (!state?.coverFilename) return false;

    let file = null;
    try {
        const index = await fetchCharacterCoverIndex(force);
        file = index.get(state.coverFilename) || null;
    } catch (error) {
        console.warn(`[${EXT}] cover index unavailable for ${state.coverFilename}`, error);
    }

    // raw.githubusercontent 使用每次刷新唯一 URL；不再依赖 jsDelivr @main 的分支缓存。
    const version = file?.sha || Date.now();
    const relative = state.coverFilename;
    const rawUrl = galleryRawUrl(relative, version);
    const cdnFallback = galleryCdnUrl(relative, version);

    state.coverBaseUrl = galleryRawUrl(relative);
    applyCharacterCoverUrl(card, rawUrl, cdnFallback);
    return true;
}

async function refreshCharacterCoversForCards(cards, force = false) {
    if (!Array.isArray(cards) || !cards.length) return;

    let index = new Map();
    try {
        index = await fetchCharacterCoverIndex(force);
    } catch (error) {
        console.warn(`[${EXT}] character cover index refresh failed; using direct raw URLs`, error);
    }

    cards.forEach(card => {
        const state = card?._hibiyaGallery;
        if (!state?.coverFilename) return;

        const file = index.get(state.coverFilename);
        const version = file?.sha || Date.now();
        const relative = state.coverFilename;
        const rawUrl = galleryRawUrl(relative, version);
        const cdnFallback = galleryCdnUrl(relative, version);

        state.coverBaseUrl = galleryRawUrl(relative);
        applyCharacterCoverUrl(card, rawUrl, cdnFallback);
    });
}

async function fetchGalleryFolderFiles(stem, force = false) {
    if (!stem) return [];

    if (galleryFolderCache.has(stem) && !force) {
        return galleryFolderCache.get(stem);
    }

    const promise = (async () => {
        const entries = await fetchGalleryRepoTree(force);
        const prefix = `${GALLERY_REPO.folder}/albums/${stem}/`;

        return entries
            .filter(item => item.path.startsWith(prefix))
            .map(item => ({
                name: item.path.slice(prefix.length),
                sha: item.sha || '',
            }))
            .filter(item => item.name && !item.name.includes('/'));
    })();

    galleryFolderCache.set(stem, promise);

    try {
        return await promise;
    } catch (error) {
        galleryFolderCache.delete(stem);
        throw error;
    }
}

function galleryImageExists(url) {
    return new Promise(resolve => {
        const img = new Image();
        let finished = false;

        const done = value => {
            if (finished) return;
            finished = true;
            img.onload = null;
            img.onerror = null;
            resolve(value);
        };

        img.onload = () => done(true);
        img.onerror = () => done(false);
        img.src = `${url}${url.includes('?') ? '&' : '?'}gallery_probe=${Date.now()}`;

        setTimeout(() => done(false), 6000);
    });
}

async function fallbackProbeGalleryFiles(stem) {
    // v1.9.2 已允许任意文件名。
    // 任意文件名无法通过“猜URL”方式可靠发现，因此图库发现以 GitHub 目录 API 为准。
    // 保留此函数仅为向后兼容，不再实际使用。
    return [];
}

async function discoverGalleryFiles(stem, force = false) {
    let files = [];

    try {
        files = await fetchGalleryFolderFiles(stem, force);
    } catch (error) {
        console.warn(
            `[${EXT}] GitHub gallery folder listing failed for ${stem}`,
            error
        );
        throw error;
    }

    const imagePattern = /\.(png|jpe?g|webp)$/i;

    return files
        .map(item => {
            // 兼容旧缓存结构（字符串）和新结构（{name, sha}）
            if (typeof item === 'string') {
                return { name: item, sha: '' };
            }
            return item || {};
        })
        .filter(item =>
            typeof item.name === 'string' &&
            imagePattern.test(item.name)
        )
        .map(item => {
            const relative =
                `albums/${stem}/${item.name}`;
            const version = item.sha || Date.now();

            return {
                name: item.name,
                sha: item.sha || '',
                // v3.8.1：图片本体优先 raw GitHub + 唯一版本参数。
                // jsDelivr 仅作为图片加载失败时的备用源，不再承担“最新内容”判断。
                url: galleryRawUrl(relative, version),
                fallbackUrl: galleryCdnUrl(relative, version),
            };
        })
        .sort((a, b) =>
            a.name.localeCompare(
                b.name,
                'zh-CN',
                {
                    numeric: true,
                    sensitivity: 'base',
                }
            )
        );
}

function setGalleryPage(card, index) {
    const state = card._hibiyaGallery;
    if (!state) return;

    const max = state.images.length;
    const safeIndex = Math.max(0, Math.min(max - 1, Number(index) || 0));
    state.index = safeIndex;

    const coverPage = card.querySelector('.hibiya-gallery-cover-page');
    const photoPage = card.querySelector('.hibiya-gallery-photo-page');
    const photoImg = card.querySelector('.hibiya-gallery-photo-img');
    const counter = card.querySelector('.hibiya-gallery-counter');
    const prev = card.querySelector('.hibiya-gallery-prev');
    const next = card.querySelector('.hibiya-gallery-next');
    const controls = card.querySelector('.hibiya-gallery-controls');

    const isCover = safeIndex === 0;

    if (coverPage) coverPage.hidden = !isCover;
    if (photoPage) photoPage.hidden = isCover;

    if (!isCover && photoImg) {
        const selected = state.images[safeIndex];
        setGalleryImageSource(
            photoImg,
            selected.url,
            selected.fallbackUrl || ''
        );
        photoImg.alt = `${state.name} 图片 ${safeIndex + 1}`;
    }

    if (counter) {
        counter.textContent = `${safeIndex + 1} / ${max}`;
    }

    if (prev) prev.disabled = safeIndex <= 0;
    if (next) next.disabled = safeIndex >= max - 1;

    if (controls) {
        controls.classList.toggle('is-single', max <= 1);
    }

    card.dataset.galleryPage = String(safeIndex);
}

function renderGalleryThumbnails(card) {
    const state = card._hibiyaGallery;
    const strip = card.querySelector('.hibiya-gallery-thumbs');
    if (!state || !strip) return;

    strip.innerHTML = '';

    // 封面缩略图
    const coverButton = document.createElement('button');
    coverButton.type = 'button';
    coverButton.className = 'hibiya-gallery-thumb is-cover';
    coverButton.dataset.galleryIndex = '0';
    coverButton.innerHTML =
        `<img alt="${state.name} 封面">`;
    strip.appendChild(coverButton);
    setGalleryImageSource(
        coverButton.querySelector('img'),
        state.coverUrl,
        state.coverFallbackUrl || ''
    );

    state.images.slice(1).forEach((image, offset) => {
        const index = offset + 1;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'hibiya-gallery-thumb';
        button.dataset.galleryIndex = String(index);
        button.innerHTML =
            `<img alt="${state.name} 图片 ${index + 1}">`;
        strip.appendChild(button);
        setGalleryImageSource(
            button.querySelector('img'),
            image.url,
            image.fallbackUrl || ''
        );
    });

    strip.querySelectorAll('.hibiya-gallery-thumb').forEach(button => {
        button.addEventListener('click', () => {
            setGalleryPage(card, Number(button.dataset.galleryIndex));
        });
    });
}

function updateGalleryThumbActiveState(card) {
    const state = card._hibiyaGallery;
    if (!state) return;

    card.querySelectorAll('.hibiya-gallery-thumb').forEach(button => {
        button.classList.toggle(
            'is-active',
            Number(button.dataset.galleryIndex) === state.index
        );
    });
}

async function loadGalleryImagesForCard(card, force = false) {
    const state = card._hibiyaGallery;
    if (!state || (state.loaded && !force) || state.loading) return;

    state.loading = true;

    const loading = card.querySelector('.hibiya-gallery-loading');
    const refresh = card.querySelector('.hibiya-gallery-refresh');

    if (loading) {
        loading.hidden = false;
        loading.textContent = '正在读取图库…';
    }
    if (refresh) refresh.disabled = true;

    try {
        // 封面与相册使用同一套“内容变化 => URL变化”的缓存策略。
        // 若 GitHub API 临时失败，仅跳过封面刷新，不阻断相册读取。
        try {
            await refreshCharacterCoverForCard(card, force);
        } catch (error) {
            console.warn(`[${EXT}] cover refresh failed for ${state.stem}`, error);
        }

        const extras = await discoverGalleryFiles(state.stem, force);

        state.images = [
            {
                name: state.coverFilename,
                url: state.coverUrl,
                fallbackUrl: state.coverFallbackUrl || '',
                cover: true,
            },
            ...extras.filter(item => item.url !== state.coverUrl),
        ];

        state.loaded = true;
        state.lastChecked = Date.now();
        state.index = Math.min(state.index, state.images.length - 1);

        renderGalleryThumbnails(card);
        setGalleryPage(card, state.index);
        updateGalleryThumbActiveState(card);

        if (loading) {
            loading.hidden = state.images.length > 1;
            loading.textContent =
                state.images.length > 1
                    ? ''
                    : '目前只有封面图';
        }
    } catch (error) {
        console.error(`[${EXT}] gallery load failed`, error);

        if (loading) {
            loading.hidden = false;
            loading.textContent = '图库读取失败，封面仍可正常查看';
        }
    } finally {
        state.loading = false;
        if (refresh) refresh.disabled = false;
    }
}

function closeCharacterGallery(card) {
    if (card?.tagName === 'DETAILS') {
        card.open = false;
    }
}

function upgradeCharacterGalleryCard(card) {
    if (!card || card.dataset.galleryUpgraded === '1') return;

    const name =
        card.querySelector('.stx-book-name')?.textContent?.trim() ||
        '人物';

    const detail = card.querySelector(':scope > .stx-book-detail');
    const coverImg =
        detail?.querySelector('.stx-book-art img') ||
        card.querySelector('.stx-book-thumb img');

    if (!detail || !coverImg) return;

    const coverUrl = coverImg.getAttribute('src') || '';
    const coverFilename = decodeURIComponent(
        coverUrl.split('/').pop()?.split('?')[0] || ''
    );
    const stem = getGalleryStemFromUrl(coverUrl);

    const originalChildren = Array.from(detail.childNodes);

    detail.innerHTML = '';
    detail.classList.add('hibiya-gallery-detail');

    const shell = document.createElement('div');
    shell.className = 'hibiya-gallery-shell';

    const header = document.createElement('div');
    header.className = 'hibiya-gallery-header';
    header.innerHTML = `
        <button type="button" class="hibiya-gallery-back">← 返回人物图鉴</button>
        <strong class="hibiya-gallery-name"></strong>
        <button type="button" class="hibiya-gallery-refresh" title="重新读取GitHub图库">↻</button>
    `;
    header.querySelector('.hibiya-gallery-name').textContent = name;

    const viewport = document.createElement('div');
    viewport.className = 'hibiya-gallery-viewport';

    const coverPage = document.createElement('div');
    coverPage.className = 'hibiya-gallery-cover-page';

    originalChildren.forEach(node => coverPage.appendChild(node));

    const photoPage = document.createElement('div');
    photoPage.className = 'hibiya-gallery-photo-page';
    photoPage.hidden = true;
    photoPage.innerHTML = `
        <img class="hibiya-gallery-photo-img" alt="">
    `;

    viewport.appendChild(coverPage);
    viewport.appendChild(photoPage);

    const controls = document.createElement('div');
    controls.className = 'hibiya-gallery-controls is-single';
    controls.innerHTML = `
        <button type="button" class="hibiya-gallery-nav hibiya-gallery-prev" aria-label="上一张">‹</button>
        <span class="hibiya-gallery-counter">1 / 1</span>
        <button type="button" class="hibiya-gallery-nav hibiya-gallery-next" aria-label="下一张">›</button>
    `;

    const thumbs = document.createElement('div');
    thumbs.className = 'hibiya-gallery-thumbs';

    const loading = document.createElement('div');
    loading.className = 'hibiya-gallery-loading';
    loading.textContent = '相册尚未读取';

    shell.appendChild(header);
    shell.appendChild(viewport);
    shell.appendChild(controls);
    shell.appendChild(thumbs);
    shell.appendChild(loading);
    detail.appendChild(shell);

    card._hibiyaGallery = {
        name,
        stem,
        coverUrl,
        coverBaseUrl: stripGalleryVersion(coverUrl),
        coverFallbackUrl: '',
        coverFilename,
        images: [
            {
                name: coverFilename,
                url: coverUrl,
                fallbackUrl: '',
                cover: true,
            },
        ],
        index: 0,
        loaded: false,
        loading: false,
        lastChecked: 0,
    };

    card.dataset.galleryUpgraded = '1';

    renderGalleryThumbnails(card);
    setGalleryPage(card, 0);
    updateGalleryThumbActiveState(card);

    const back = card.querySelector('.hibiya-gallery-back');
    const refresh = card.querySelector('.hibiya-gallery-refresh');
    const prev = card.querySelector('.hibiya-gallery-prev');
    const next = card.querySelector('.hibiya-gallery-next');

    back?.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        closeCharacterGallery(card);
    });

    refresh?.addEventListener('click', async event => {
        event.preventDefault();
        event.stopPropagation();

        galleryFolderCache.delete(card._hibiyaGallery.stem);
        clearCharacterCoverCache();
        galleryRepoTreeCache = null;
        galleryRepoTreeFetchedAt = 0;
        galleryRepoTreePromise = null;
        galleryGithubApiCooldownUntil = 0;
        card._hibiyaGallery.loaded = false;
        await loadGalleryImagesForCard(card, true);
    });

    prev?.addEventListener('click', event => {
        event.preventDefault();
        setGalleryPage(card, card._hibiyaGallery.index - 1);
        updateGalleryThumbActiveState(card);
    });

    next?.addEventListener('click', event => {
        event.preventDefault();
        setGalleryPage(card, card._hibiyaGallery.index + 1);
        updateGalleryThumbActiveState(card);
    });

    // 图片页支持鼠标滚轮横向/触摸板轻微切换不做自动处理，
    // 避免误翻。仅支持按钮、缩略图和键盘方向键。
    card.addEventListener('keydown', event => {
        if (!card.open) return;

        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            setGalleryPage(card, card._hibiyaGallery.index - 1);
            updateGalleryThumbActiveState(card);
        }

        if (event.key === 'ArrowRight') {
            event.preventDefault();
            setGalleryPage(card, card._hibiyaGallery.index + 1);
            updateGalleryThumbActiveState(card);
        }
    });

    card.addEventListener('toggle', async () => {
        if (!card.open) return;

        // 同一人物分类里只展开一个人物，避免详情互相挤压。
        const grid = card.closest('.stx-book-grid');
        grid?.querySelectorAll(':scope > .stx-book-char[open]').forEach(other => {
            if (other !== card) other.open = false;
        });

        const stale =
            !card._hibiyaGallery.lastChecked ||
            (Date.now() - card._hibiyaGallery.lastChecked) > 30000;

        if (stale) {
            galleryFolderCache.delete(card._hibiyaGallery.stem);
            clearCharacterCoverCache();
            card._hibiyaGallery.loaded = false;
        }

        await loadGalleryImagesForCard(card, stale);
    });
}

async function refreshAllCharacterGalleries({ openOnly = false } = {}) {
    // 用户主动刷新：清理内存索引并尝试重新读取远端；远端失败仍会自动回退。
    galleryFolderCache.clear();
    clearCharacterCoverCache();
    galleryRepoTreeCache = null;
    galleryRepoTreeFetchedAt = 0;
    galleryRepoTreePromise = null;
    galleryGithubApiCooldownUntil = 0;

    const host = document.getElementById('hibiya-status-host');
    if (!host) return;

    const cards = Array.from(host.querySelectorAll('.stx-book-char'))
        .filter(card => card?._hibiyaGallery);

    // 即使人物相册尚未打开，也刷新列表缩略图和详情封面。
    await refreshCharacterCoversForCards(cards, true);

    const targets = openOnly
        ? cards.filter(card => card.open)
        : cards.filter(card => card._hibiyaGallery.loaded || card.open);

    for (const card of targets) {
        try {
            card._hibiyaGallery.loaded = false;
            await loadGalleryImagesForCard(card, true);
        } catch (error) {
            console.warn(`[${EXT}] refresh gallery failed`, error);
        }
    }
}

function initCharacterGallery() {
    const host = document.getElementById('hibiya-status-host');
    if (!host) return;

    const cards = Array.from(host.querySelectorAll('.stx-book-char'));
    cards.forEach(card => {
        upgradeCharacterGalleryCard(card);
    });

    // 面板首次创建/重新渲染时也主动检查封面版本。
    // 30 秒内复用同一次 characters 根目录结果，避免频繁请求 GitHub API。
    void refreshCharacterCoversForCards(
        cards.filter(card => card?._hibiyaGallery),
        false
    );
}


// ============================================================
// v2.2 近期重要日程
// ============================================================

const IMPORTANT_EVENTS = [
    // 2026 关东大会东京预选
    {date:'2026-04-12', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 首个比赛日'},
    {date:'2026-04-19', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 后续比赛日'},
    {date:'2026-04-26', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 后续比赛日'},
    {date:'2026-04-29', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 后续比赛日'},
    {date:'2026-05-03', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 决赛阶段'},
    {date:'2026-05-04', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 决赛阶段'},
    {date:'2026-05-05', type:'basketball', tournament:'关东大会东京预选', title:'关东大会东京预选 · 最终日'},

    // 日比谷官方校内活动
    {date:'2026-05-08', type:'school', title:'日比谷高校 · 体育大会'},
    {date:'2026-06-18', type:'school', title:'日比谷高校 · 合唱祭'},
    {date:'2026-09-12', type:'school', title:'第51回星陵祭 · 第1日'},
    {date:'2026-09-13', type:'school', title:'第51回星陵祭 · 第2日'},

    // 关东大会本大会：仅取得资格后出现
    {date:'2026-06-06', type:'basketball', tournament:'关东大会', qualification:'关东大会', title:'关东大会 · 第1日（宇都宫）'},
    {date:'2026-06-07', type:'basketball', tournament:'关东大会', qualification:'关东大会', title:'关东大会 · 第2日（宇都宫）'},

    // Inter-High 东京预选
    {date:'2026-05-24', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 首个比赛日'},
    {date:'2026-05-31', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 后续比赛日'},
    {date:'2026-06-07', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 后续比赛日'},
    {date:'2026-06-14', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 后续比赛日'},
    {date:'2026-06-20', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 后续比赛日'},
    {date:'2026-06-21', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 后续比赛日'},
    {date:'2026-06-26', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 最终四强阶段'},
    {date:'2026-06-27', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 最终四强阶段'},
    {date:'2026-06-28', type:'basketball', tournament:'Inter-High东京预选', title:'Inter-High东京预选 · 最终日'},

    // 全国IH：取得资格后出现
    {date:'2026-07-27', type:'basketball', tournament:'全国Inter-High', qualification:'全国Inter-High', title:'全国Inter-High · 开幕'},
    {date:'2026-07-28', type:'basketball', tournament:'全国Inter-High', qualification:'全国Inter-High', title:'全国Inter-High · 比赛开始'},
    {date:'2026-08-02', type:'basketball', tournament:'全国Inter-High', qualification:'全国Inter-High', title:'全国Inter-High · 最终日'},

    // 秋季赛事
    {date:'2026-10-18', type:'basketball', tournament:'新人战支部预选', title:'新人战支部预选 · 开始'},
    {date:'2026-11-15', type:'basketball', tournament:'新人战支部预选', title:'新人战支部预选 · 最终日'},
    {date:'2026-10-25', type:'basketball', tournament:'Winter Cup东京第二次预选', title:'Winter Cup东京第二次预选 · 开始'},
    {date:'2026-11-08', type:'basketball', tournament:'Winter Cup东京第二次预选', title:'Winter Cup东京第二次预选 · 最终日'},

    // Winter Cup全国赛：取得资格后出现
    {date:'2026-12-23', type:'basketball', tournament:'Winter Cup全国赛', qualification:'Winter Cup全国赛', title:'Winter Cup全国赛 · 开始'},
    {date:'2026-12-29', type:'basketball', tournament:'Winter Cup全国赛', qualification:'Winter Cup全国赛', title:'Winter Cup全国赛 · 最终日'},

    // 2027
    {date:'2027-01-09', type:'basketball', tournament:'新人战本大会', title:'新人战本大会 · 开始'},
    {date:'2027-01-24', type:'basketball', tournament:'新人战本大会', title:'新人战本大会 · 最终日'},
    {date:'2027-02-06', type:'basketball', tournament:'关东新人大会', qualification:'关东新人大会', title:'关东新人大会 · 第1日'},
    {date:'2027-02-07', type:'basketball', tournament:'关东新人大会', qualification:'关东新人大会', title:'关东新人大会 · 第2日'},
];

function parseDateUtc(dateText) {
    const match = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;

    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function daysBetweenDates(fromDate, toDate) {
    const a = parseDateUtc(fromDate);
    const b = parseDateUtc(toDate);
    if (a === null || b === null) return null;
    return Math.round((b - a) / 86400000);
}

function parseNameSet(value) {
    const text = String(value ?? '').trim();
    if (!text || /^(无|暂无|none|null)$/i.test(text)) return new Set();

    return new Set(
        text.split(/[、,，;；|/\n]+/)
            .map(item => item.trim())
            .filter(Boolean)
    );
}

function nameSetContainsLoose(set, target) {
    if (!target) return false;
    for (const value of set) {
        if (value === target || value.includes(target) || target.includes(value)) {
            return true;
        }
    }
    return false;
}

function tournamentMatches(a, b) {
    const x = String(a ?? '').trim();
    const y = String(b ?? '').trim();
    if (!x || !y || x === '无' || y === '无') return false;
    return x === y || x.includes(y) || y.includes(x);
}

function getVisibleImportantEvents(stat, limit = 6) {
    const world = stat?.世界状态 || {};
    const tournament = stat?.篮球赛事状态 || {};

    const today = String(world.date || '');
    if (!today) return [];

    const eliminated = parseNameSet(tournament.eliminated_competitions);
    const qualified = parseNameSet(tournament.qualified_competitions);

    return IMPORTANT_EVENTS
        .filter(event => {
            const diff = daysBetweenDates(today, event.date);
            if (diff === null || diff < 0) return false;

            if (event.tournament) {
                const eliminatedByList = nameSetContainsLoose(eliminated, event.tournament);
                const eliminatedCurrent =
                    tournamentMatches(tournament.competition, event.tournament) &&
                    String(tournament.status || '') === '淘汰';

                if (eliminatedByList || eliminatedCurrent) return false;
            }

            if (event.qualification) {
                if (!nameSetContainsLoose(qualified, event.qualification)) return false;
            }

            return true;
        })
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, limit)
        .map(event => {
            const diff = daysBetweenDates(today, event.date);
            let title = event.title;
            let subtitle = event.type === 'basketball' ? '篮球赛事' : '学校活动';

            const sameTournament =
                event.tournament &&
                tournamentMatches(tournament.competition, event.tournament);

            const sameNextDate =
                sameTournament &&
                String(tournament.next_match_date || '') === event.date;

            if (sameNextDate) {
                const round = String(tournament.round || '').trim();
                const opponent = String(tournament.opponent || '').trim();

                if (round && round !== '无') {
                    title = `${event.tournament} · ${round}`;
                }

                if (opponent && opponent !== '无') {
                    subtitle = `对阵 ${opponent} · 单场淘汰`;
                }
            }

            return {
                ...event,
                diff,
                displayTitle: title,
                subtitle,
            };
        });
}

function renderImportantSchedule() {
    const host = document.getElementById('hibiya-important-schedule');
    const nextHost = document.getElementById('hibiya-next-important-event');
    if (!host || !nextHost) return;

    const stat = getLatestStatData();

    if (!stat) {
        nextHost.innerHTML = `<div class="hibiya-schedule-empty">暂无MVU数据。</div>`;
        host.innerHTML = '';
        return;
    }

    const events = getVisibleImportantEvents(stat, 6);

    if (!events.length) {
        nextHost.innerHTML = `<div class="hibiya-schedule-empty">当前没有已登记的未来重要日程。</div>`;
        host.innerHTML = '';
        return;
    }

    const first = events[0];
    const distance =
        first.diff === 0
            ? '今天'
            : first.diff === 1
                ? '明天'
                : `距离 ${first.diff} 天`;

    nextHost.innerHTML = `
        <div class="hibiya-next-event-date">${esc(first.date)}</div>
        <div class="hibiya-next-event-main">${esc(first.displayTitle)}</div>
        <div class="hibiya-next-event-meta">${esc(distance)} · ${esc(first.subtitle)}</div>
    `;

    host.innerHTML = events.slice(1).map(event => {
        const distanceText =
            event.diff === 0 ? '今天' :
            event.diff === 1 ? '明天' :
            `${event.diff}天`;

        return `
            <article class="hibiya-schedule-row">
                <div class="hibiya-schedule-date">${esc(event.date.slice(5))}</div>
                <div class="hibiya-schedule-content">
                    <strong>${esc(event.displayTitle)}</strong>
                    <span>${esc(event.subtitle)}</span>
                </div>
                <div class="hibiya-schedule-distance">${esc(distanceText)}</div>
            </article>
        `;
    }).join('');
}

// ============================================================
// 世界状态：直接用 STATUS_TEMPLATE + stat_data
// ============================================================

function ensureStatusTemplate() {
    const host = document.getElementById('hibiya-status-host');
    if (!host) return null;

    if (!host.querySelector('.stx-wrap')) {
        host.innerHTML = STATUS_TEMPLATE;
    }

    // STATUS_TEMPLATE 创建后把原单图人物详情升级成多图相册。
    initCharacterGallery();

    return host;
}

function renderWorldStatus() {
    const host = ensureStatusTemplate();
    if (!host) return;

    renderImportantSchedule();

    const stat = getLatestStatData();
    const diagnostic = document.getElementById('hibiya-status-diagnostic');

    if (!stat) {
        if (diagnostic) diagnostic.textContent = mvuReady ? 'MVU：已连接 · 暂无 stat_data' : 'MVU：未连接';
        renderTimeEnvironmentSummary();
        host.querySelectorAll('[data-st-field]').forEach(el => {
            const fallback = el.getAttribute('data-st-default') || '--';
            el.textContent = fallback;
        });
        return;
    }

    if (diagnostic) diagnostic.textContent = 'MVU：已连接 · 直接读取最新楼层';

    host.querySelectorAll('[data-st-field]').forEach(el => {
        const path = el.getAttribute('data-st-field');
        const value = getPath(stat, path);

        if (value === undefined || value === null) {
            el.textContent = el.getAttribute('data-st-default') || '--';
            return;
        }

        if (typeof value === 'boolean') el.textContent = value ? '是' : '否';
        else if (typeof value === 'object') el.textContent = JSON.stringify(value);
        else el.textContent = String(value);
    });
    renderTimeEnvironmentSummary();
}

function startMvuRefreshLoop() {
    if (refreshTimer) clearInterval(refreshTimer);

    refreshTimer = setInterval(() => {
        // 世界状态仍然保持实时刷新。
        renderWorldStatus();

        // 当前状态读取最新有效状态；若MVU镜像仍落后于已提交权威时间，后台继续无感写回。
        renderCurrentStatus();
        reconcileCommittedWorldClockOverride().catch(error => console.warn(`[${EXT}] committed time refresh reconcile failed`, error));

        syncBasketballOutcomeTarget();
        reconcileBasketballLifecycle();
        reconcileAuthoritativeBasketballLedger();
        renderBasketballControl(false);
        renderRelationshipAutopilotUi();

        // v3.8.5：只在最新楼层恰好命中“废弃4月8日初始化整组签名”时启动修复。
        // 正常情况下只是一次很轻的字段比较，不在定时器里扫描历史或反复保存metadata。
        const timelineStat = getLatestStatData();
        if (!timelineGuardBusy && timelineStat && isLegacyBootstrapSnapshot(worldSnapshotFromStat(timelineStat, 'watch'))) {
            timelineGuardBusy = true;
            ensureGameStartWorldTimeBaseline()
                .catch(error => console.warn(`[${EXT}] periodic timeline guard failed`, error))
                .finally(() => { timelineGuardBusy = false; });
        }

        // 重要：不要在定时器里反复 renderRelationEditor()。
        // 否则用户正在输入 10 时，MVU 旧值 0 会再次覆盖输入框。
    }, 1200);
}


// ============================================================
// v2.1 当前状态：场景人物 + 关系变化历史
// ============================================================

function truncateStatusText(value, max = 90) {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    return text.length > max ? `${text.slice(0, max)}…` : text;
}

function getChatMessageText(message) {
    if (!message || typeof message !== 'object') return '';

    const candidates = [
        message.mes,
        message.message,
        message.content,
        message.text,
    ];

    for (const value of candidates) {
        if (typeof value === 'string' && value.trim()) return value;
    }

    return '';
}

function stripNonNarrativeStatusText(value) {
    let text = String(value ?? '');

    // 去掉扩展/状态栏类HTML，避免五位女主姓名因为状态模板而被误判为“在场”。
    text = text.replace(/<div[^>]*class=["'][^"']*\bstx-wrap\b[^"']*["'][^>]*>[\s\S]*$/i, '');
    text = text.replace(/<details[^>]*class=["'][^"']*\bstx-fold\b[^"']*["'][^>]*>[\s\S]*?<\/details>/gi, '');

    // 去掉常见后台/MVU块。
    text = text.replace(/<!--[\s\S]*?-->/g, '');
    text = text.replace(/<UpdateVariable[\s\S]*?<\/UpdateVariable>/gi, '');
    text = text.replace(/<stat_data[\s\S]*?<\/stat_data>/gi, '');
    text = text.replace(/```(?:yaml|json|text)?\s*[\s\S]*?(?:世界状态|藤原千夏关系|白石澪关系|橘葵关系|三浦夏帆关系|御影玲奈关系)[\s\S]*?```/gi, '');

    return text.trim();
}

function getStrictCurrentNarrativeText() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];
    if (!chat.length) return '';

    const visible = chat
        .filter(message => !message?.is_system)
        .slice(-2)
        .map(getChatMessageText)
        .map(stripNonNarrativeStatusText)
        .filter(Boolean);

    return visible.join('\n');
}

function normalizeSceneCharactersField(value) {
    if (Array.isArray(value)) {
        return {
            present: true,
            names: value.map(item => String(item ?? '').trim()).filter(Boolean),
        };
    }

    if (value === undefined || value === null) {
        return {
            present: false,
            names: [],
        };
    }

    const text = String(value).trim();

    if (!text) {
        return {
            present: true,
            names: [],
        };
    }

    if (/^(无|暂无|没有|none|null|\[\])$/i.test(text)) {
        return {
            present: true,
            names: [],
        };
    }

    return {
        present: true,
        names: text
            .split(/[、,，;；|/\n]+/)
            .map(item => item.trim())
            .filter(Boolean),
    };
}

function resolveRegisteredSceneCharacter(rawName) {
    const token = String(rawName ?? '').trim();
    if (!token) return null;

    for (const [name, meta] of Object.entries(CHARACTER_META)) {
        if (name === token) return name;

        if ((meta.aliases || []).some(alias =>
            alias === token || token.includes(alias)
        )) {
            return name;
        }
    }

    return null;
}

function buildHeroineRelationSnapshot() {
    const stat = getLatestStatData();
    if (!stat) return {};

    const result = {};

    for (const name of HEROINES) {
        const rel = stat?.[`${name}关系`] || {};

        result[name] = {
            closeness: clamp100(rel.closeness ?? 0),
            trust: clamp100(rel.trust ?? 0),
            romance: clamp100(rel.romance ?? 0),
            stage: rel.relationship_stage ?? '陌生',
            notes: String(rel.relationship_notes ?? ''),
            changeReason: String(rel.relationship_change_reason ?? ''),
        };
    }

    return result;
}

async function ensureRelationshipHistoryBaseline() {
    const current = buildHeroineRelationSnapshot();
    if (!Object.keys(current).length) return false;

    const last = state.relationshipLastSnapshot || {};
    const hasBaseline = HEROINES.some(name => last?.[name]);

    if (!hasBaseline) {
        state.relationshipLastSnapshot = cloneData(current);
        await saveStateToMetadata();
    }

    return true;
}

async function syncRelationshipHistoryBaselineWithoutLog() {
    const current = buildHeroineRelationSnapshot();
    if (!Object.keys(current).length) return false;

    state.relationshipLastSnapshot = cloneData(current);
    await saveStateToMetadata();
    renderCurrentStatus();
    return true;
}

function relationDeltaInfo(key, before, after) {
    const labels = {
        closeness: '亲近',
        trust: '信任',
        romance: '恋爱',
    };

    const a = Number(before?.[key] ?? 0);
    const b = Number(after?.[key] ?? 0);

    if (a === b) return null;

    const delta = b - a;

    return {
        key,
        label: labels[key] || key,
        before: a,
        after: b,
        delta,
        direction: delta > 0 ? 'up' : 'down',
    };
}

function relationshipTrendSummary(deltas = [], stageChanged = false) {
    const ups = deltas.filter(item => item?.direction === 'up').length;
    const downs = deltas.filter(item => item?.direction === 'down').length;

    if (ups > 0 && downs > 0) {
        return {
            kind: 'mixed',
            label: stageChanged ? '混合变化 · 阶段变化' : '混合变化',
        };
    }

    if (downs > 0) {
        return {
            kind: 'down',
            label: stageChanged ? '关系恶化 · 阶段变化' : '关系恶化',
        };
    }

    if (ups > 0) {
        return {
            kind: 'up',
            label: stageChanged ? '关系升温 · 阶段变化' : '关系升温',
        };
    }

    if (stageChanged) {
        return {
            kind: 'stage',
            label: '关系阶段变化',
        };
    }

    return {
        kind: 'neutral',
        label: '关系变化',
    };
}

function currentWorldHistoryContext() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};

    return {
        date: String(world.date ?? ''),
        time: String(world.time ?? ''),
        location: String(world.location ?? ''),
        scene: String(world.current_scene ?? ''),
    };
}

function relationshipHistorySourceIsManual(source = '') {
    const text = String(source || '');
    return /导演手动|恢复修改前关系/.test(text);
}

function freshRelationshipChangeReason(before, after) {
    const current = String(after?.changeReason ?? '').trim();
    const previous = String(before?.changeReason ?? '').trim();

    if (!current) return '';
    if (current === previous) return '';

    return current;
}

// v3.10.22：自然剧情漏写relationship_change_reason时的正文自动补证。
// 轻松动漫恋爱模式：正文只要能直接验证关系确有推进，就保留合理反馈；真正中性/程序性片段才回滚。
function relationshipEvidenceNarrativeText() {
    return String(getStrictCurrentNarrativeText() || '')
        .replace(/\s+/g, ' ')
        .trim();
}

function relationshipEvidenceHasTargetContext(name, text) {
    const aliases = CHARACTER_META?.[name]?.aliases || [name];
    if (aliases.some(alias => alias && text.includes(alias))) return true;

    try {
        return findCurrentSceneCharacters().includes(name);
    } catch {
        return false;
    }
}

function relationshipEvidenceMatch(text, regexes = []) {
    return regexes.some(regex => regex.test(text));
}

function relationshipAutoAcceptedValue(beforeValue, afterValue, cap) {
    const a = Number(beforeValue ?? 0);
    const b = Number(afterValue ?? 0);
    const delta = b - a;
    if (!Number.isFinite(delta) || delta === 0) return a;
    const limited = Math.sign(delta) * Math.min(Math.abs(delta), Math.max(0, Number(cap) || 0));
    return clamp100(a + limited);
}

function buildAutoRelationshipEvidence(name, before, after) {
    const text = relationshipEvidenceNarrativeText();
    if (!text || !relationshipEvidenceHasTargetContext(name, text)) return null;

    const result = {
        closeness: Number(before.closeness ?? 0),
        trust: Number(before.trust ?? 0),
        romance: Number(before.romance ?? 0),
        stage: String(before.stage ?? '陌生'),
    };
    const reasons = [];

    const closenessDelta = Number(after.closeness ?? 0) - Number(before.closeness ?? 0);
    const trustDelta = Number(after.trust ?? 0) - Number(before.trust ?? 0);
    const romanceDelta = Number(after.romance ?? 0) - Number(before.romance ?? 0);

    const musicEvent = relationshipEvidenceMatch(text, [
        /弹(?:奏)?吉他/, /弹琴/, /为.{0,10}演奏/, /演奏(?:了|一首|一段)/,
    ]);
    const positiveReaction = relationshipEvidenceMatch(text, [
        /认真(?:地)?(?:听|看)/, /专注(?:地)?(?:听|看)/, /听得.{0,6}认真/,
        /明显.{0,8}(?:开心|高兴|放松|享受|自在)/, /露出.{0,6}笑/, /笑(?:了|起来|出声)/,
        /(?:再|继续)(?:弹|唱|演奏|来一首|来一次|聊|说)/, /(?:别停|还想听|意犹未尽)/,
        /主动.{0,12}(?:继续|再来|留下|延长|靠近|邀请|追问|搭话|找他)/,
        /没有马上(?:走|离开)/, /又(?:问|补充|说)了/, /话明显多了/, /语气.{0,6}(?:放松|轻快|柔和)/,
        /主动.{0,8}(?:笑|回应|接话|问回去|分享)/, /愿意.{0,8}(?:继续聊|多待|留下|听下去)/, /眼睛.{0,5}(?:亮|弯)/,
    ]);
    const meaningfulPositiveEvent = relationshipEvidenceMatch(text, [
        /专门.{0,12}(?:为|陪|帮)/, /为.{0,10}(?:准备|做|弹|演奏|唱)/,
        /陪.{0,10}(?:去|做|练|看|等|散步|回家)/, /帮.{0,12}(?:解决|完成|整理|处理|拿|找)/,
        /一起.{0,12}(?:完成|准备|练习|看|散步|回家|做|聊天|待)/, /分享.{0,8}(?:私人|秘密|自己的|经历|习惯|想法)/,
        /主动.{0,10}(?:告诉|问起|说起|提到).{0,12}(?:自己|以前|家里|喜欢|讨厌)/,
    ]);
    const strongPrivatePositive = relationshipEvidenceMatch(text, [
        /专门/, /私人/, /单独/, /两个人/, /主动.{0,8}(?:继续|延长|留下|邀请)/, /意犹未尽/, /还想听/,
        /分享.{0,8}(?:秘密|私人|烦恼|脆弱|心事)/,
    ]);

    const negativeTrigger = relationshipEvidenceMatch(text, [
        /无视.{0,10}拒绝/, /强迫/, /逼迫/, /嘲讽/, /羞辱/, /冒犯/, /越界/,
        /失约/, /放鸽子/, /泄露(?:秘密|隐私)/, /撒谎/, /欺骗/, /故意冷落/,
    ]);
    const negativeReaction = relationshipEvidenceMatch(text, [
        /明显.{0,8}(?:不适|反感|厌烦|失望|生气|压力)/, /冷下脸/, /后退.{0,6}(?:一步|半步)/,
        /避开/, /不想再/, /拒绝继续/, /疏远/, /不再信任/, /感到被冒犯/,
    ]);

    const trustPositiveAction = relationshipEvidenceMatch(text, [
        /兑现.{0,10}(?:约定|承诺)/, /履行.{0,10}(?:约定|承诺)/, /说到做到/,
        /守信/, /保密/, /没有泄露/, /尊重.{0,8}(?:隐私|边界|拒绝)/,
        /关键时刻.{0,12}(?:帮助|赶到|支持|保护)/, /认真.{0,8}(?:听完|听她说|帮她)/,
    ]);
    const trustPositiveReaction = relationshipEvidenceMatch(text, [
        /(?:更|明显)?信任/, /放心/, /安心/, /愿意.{0,8}(?:告诉|依赖|交给|托付|拜托|求助)/, /相信(?:他|陈予哲)/,
        /主动.{0,10}(?:倾诉|说起|告诉).{0,12}(?:烦恼|心事|秘密|私人|家里)/,
        /把.{0,10}(?:事情|东西|任务).{0,8}(?:交给|拜托给)(?:他|陈予哲)/,
        /主动.{0,8}(?:问他意见|听他的建议|让他帮忙)/, /在(?:他|陈予哲)面前.{0,8}(?:放松|安心|放心)/, /接受.{0,8}(?:帮助|建议|照顾)/,
    ]);
    const trustNegativeEvidence = relationshipEvidenceMatch(text, [
        /撒谎/, /欺骗/, /泄露(?:秘密|隐私)/, /违背.{0,8}(?:承诺|约定)/,
        /严重失约/, /放鸽子/, /利用.{0,6}信任/, /不再相信/, /失去信任/, /无法信任/,
    ]);

    const blushReaction = relationshipEvidenceMatch(text, [
        /脸.{0,4}(?:红|热)/, /脸红/, /耳(?:朵|尖).{0,4}(?:红|热)/, /耳根.{0,4}(?:红|热)/,
        /面颊.{0,4}(?:红|热)/, /一下子.{0,6}(?:红了|热起来)/,
    ]);
    const flusteredRomanceReaction = relationshipEvidenceMatch(text, [
        /明显.{0,8}(?:害羞|慌乱|不好意思|不自在)/, /突然.{0,6}(?:卡住|说不出话|移开视线)/,
        /被.{0,10}(?:夸|靠近|注视|调侃).{0,8}(?:害羞|脸红|耳红|慌)/,
        /嘴上.{0,8}(?:否认|找补)/, /越解释.{0,8}(?:越|更).{0,6}(?:害羞|脸红|慌)/,
    ]);
    const romancePositiveEvidence = relationshipEvidenceMatch(text, [
        /明确.{0,8}心动/, /心动/, /心跳.{0,8}(?:加速|变快|漏了一拍)/,
        /意识到.{0,10}(?:喜欢|特殊在意)/, /特殊在意/, /喜欢上/,
        /期待.{0,10}(?:单独|两个人|二人)/, /不想.{0,12}(?:两人|单独|这段).{0,8}结束/,
        /只想和.{0,8}(?:陈予哲|他)/, /吃醋/, /在意.{0,8}(?:他和|陈予哲和)/,
        /主动.{0,10}(?:想见|找他|靠近|等他|约他|留他)/,
        /反复.{0,8}(?:看他|偷看|注意他)/, /很在意.{0,8}(?:他的|陈予哲的)/, /想和.{0,8}(?:他|陈予哲).{0,8}(?:多待|继续聊|一起)/,
    ]) || blushReaction || flusteredRomanceReaction;
    const romanceNegativeEvidence = relationshipEvidenceMatch(text, [
        /感情.{0,8}受伤/, /恋爱.{0,8}失望/, /心冷/, /不再心动/,
        /恋爱期待.{0,8}破灭/, /明确.{0,8}(?:不想|拒绝).{0,8}(?:恋爱|交往)/,
        /持续纠缠/,
    ]);

    if (closenessDelta > 0) {
        if (musicEvent && positiveReaction) {
            result.closeness = relationshipAutoAcceptedValue(before.closeness, after.closeness, 4);
            reasons.push(`陈予哲本轮为${name}弹奏/演奏，${name}明确投入、愉快或愿意延长这次互动，形成了有记忆点的私人相处`);
        } else if (meaningfulPositiveEvent && positiveReaction) {
            result.closeness = relationshipAutoAcceptedValue(before.closeness, after.closeness, strongPrivatePositive ? 4 : 3);
            reasons.push(`陈予哲与${name}本轮发生了有实际内容的正向共同互动，${name}明确表现出更愿意继续相处或更放松愉快`);
        } else if (positiveReaction) {
            result.closeness = relationshipAutoAcceptedValue(before.closeness, after.closeness, 2);
            reasons.push(`${name}在本轮普通交流中明确表现出愉快、放松、主动接话或愿意继续相处，形成了可累计的亲近感`);
        }
    } else if (closenessDelta < 0 && negativeTrigger && negativeReaction) {
        result.closeness = relationshipAutoAcceptedValue(before.closeness, after.closeness, 2);
        reasons.push(`${name}本轮因陈予哲的具体言行明确产生不适、反感或疏远反应`);
    }

    if (trustDelta > 0 && trustPositiveAction && trustPositiveReaction) {
        result.trust = relationshipAutoAcceptedValue(before.trust, after.trust, 3);
        reasons.push(`陈予哲本轮以守信、可靠、帮助或尊重边界的行为获得了${name}明确的信任/依赖反应`);
    } else if (trustDelta > 0 && trustPositiveReaction) {
        result.trust = relationshipAutoAcceptedValue(before.trust, after.trust, 2);
        reasons.push(`${name}本轮接受帮助、主动依赖、托付、求助、听取意见或分享私人内容，表现出可累计的信任增加`);
    } else if (trustDelta < 0 && trustNegativeEvidence && negativeReaction) {
        result.trust = relationshipAutoAcceptedValue(before.trust, after.trust, 2);
        reasons.push(`陈予哲本轮的失信、欺骗、泄露隐私或越界行为使${name}明确降低了信任`);
    }

    if (romanceDelta > 0 && romancePositiveEvidence) {
        const strongRomance = relationshipEvidenceMatch(text, [
            /明确.{0,8}心动/, /心跳.{0,8}(?:加速|变快|漏了一拍)/, /吃醋/,
            /期待.{0,10}(?:单独|两个人|二人)/, /只想和.{0,8}(?:陈予哲|他)/, /意识到.{0,10}(?:喜欢|特殊在意)/,
        ]);
        result.romance = relationshipAutoAcceptedValue(before.romance, after.romance, strongRomance ? 3 : 2);
        reasons.push(`${name}本轮出现了区别于普通朋友的脸红、害羞、特殊在意、心动或其他明确恋爱意味反应`);
    } else if (romanceDelta < 0 && romanceNegativeEvidence) {
        result.romance = relationshipAutoAcceptedValue(before.romance, after.romance, 1);
        reasons.push(`${name}本轮出现了明确的恋爱情感受挫或冷却反应`);
    }

    // 单次正文自动补证永远不能替代relationship_stage的长期事实判断。
    // 漏填显式凭证时，阶段变化一律回退；如果阶段真的该变，模型必须自己给出新鲜具体原因。
    result.stage = String(before.stage ?? '陌生');

    const changed =
        Number(result.closeness) !== Number(before.closeness) ||
        Number(result.trust) !== Number(before.trust) ||
        Number(result.romance) !== Number(before.romance);

    if (!changed || !reasons.length) return null;

    return {
        accepted: result,
        reason: reasons.join('；'),
    };
}

async function writeAutoRelationshipEvidenceToMvu(name, evidence) {
    if (!evidence?.accepted || !evidence?.reason) return false;
    const base = `${name}关系`;
    return await updateMvu({
        [`${base}.closeness`]: evidence.accepted.closeness,
        [`${base}.trust`]: evidence.accepted.trust,
        [`${base}.romance`]: evidence.accepted.romance,
        [`${base}.relationship_stage`]: evidence.accepted.stage,
        [`${base}.relationship_change_reason`]: evidence.reason,
    });
}

async function rollbackUnverifiedNaturalRelationshipChange(name, before, source = '自然剧情') {
    try {
        const ok = await writeRelationToMvu(name, {
            closeness: before.closeness,
            trust: before.trust,
            romance: before.romance,
            stage: before.stage,
        });

        if (ok) {
            notify(
                `${name}本轮关系变化已回滚：既没有新的原因凭证，本轮正文也没有找到足以支持该变化的可验证关系事实。`,
                'warning'
            );
        }

        return !!ok;
    } catch (error) {
        console.warn(`[${EXT}] rollback unverified relationship change failed`, name, error);
        return false;
    }
}

async function captureRelationshipChanges(source = '自然剧情') {
    const current = buildHeroineRelationSnapshot();
    if (!Object.keys(current).length) return false;

    const previous = state.relationshipLastSnapshot || {};
    const hasBaseline = HEROINES.some(name => previous?.[name]);

    if (!hasBaseline) {
        state.relationshipLastSnapshot = cloneData(current);
        await saveStateToMetadata();
        renderCurrentStatus();
        return false;
    }

    const world = currentWorldHistoryContext();
    const entries = [];

    for (const name of HEROINES) {
        const before = previous?.[name];
        let after = current?.[name];

        if (!before || !after) continue;

        const initiallyChanged =
            Number(before.closeness) !== Number(after.closeness) ||
            Number(before.trust) !== Number(after.trust) ||
            Number(before.romance) !== Number(after.romance) ||
            String(before.stage ?? '') !== String(after.stage ?? '');

        if (!initiallyChanged) continue;

        const explicitReason = freshRelationshipChangeReason(before, after);
        const manualSource = relationshipHistorySourceIsManual(source);
        let reason = '';

        if (manualSource) {
            reason = truncateStatusText(source, 110);
        } else if (explicitReason) {
            reason = truncateStatusText(explicitReason, 110);
        } else {
            // v3.10.14：缺少显式凭证时不立刻回滚。
            // 先用本轮真实正文做保守自动补证；只保留正文明确支持的小幅字段变化。
            const autoEvidence = buildAutoRelationshipEvidence(name, before, after);

            if (!autoEvidence) {
                await rollbackUnverifiedNaturalRelationshipChange(name, before, source);
                current[name] = cloneData(before);
                continue;
            }

            const wrote = await writeAutoRelationshipEvidenceToMvu(name, autoEvidence);
            if (!wrote) {
                await rollbackUnverifiedNaturalRelationshipChange(name, before, source);
                current[name] = cloneData(before);
                continue;
            }

            after = {
                ...after,
                closeness: autoEvidence.accepted.closeness,
                trust: autoEvidence.accepted.trust,
                romance: autoEvidence.accepted.romance,
                stage: autoEvidence.accepted.stage,
                changeReason: autoEvidence.reason,
            };
            current[name] = cloneData(after);
            reason = truncateStatusText(autoEvidence.reason, 110);

            notify(
                `${name}本轮关系变化缺少显式原因凭证，已依据正文自动补证并只保留可验证的小幅变化。`,
                'info'
            );
        }

        const deltas = [
            relationDeltaInfo('closeness', before, after),
            relationDeltaInfo('trust', before, after),
            relationDeltaInfo('romance', before, after),
        ].filter(Boolean);

        const stageChanged =
            String(before.stage ?? '') !== String(after.stage ?? '');

        const stageChange = stageChanged
            ? {
                before: before.stage || '—',
                after: after.stage || '—',
            }
            : null;

        // 自动补证校准后若所有变化都被撤回，就不建立历史条目。
        if (!deltas.length && !stageChanged) continue;

        const changes = deltas.map(item => {
            const sign = item.delta > 0 ? '+' : '';
            return `${item.label} ${item.before}→${item.after} (${sign}${item.delta})`;
        });

        if (stageChange) {
            changes.push(`阶段 ${stageChange.before}→${stageChange.after}`);
        }

        const trend = relationshipTrendSummary(deltas, stageChanged);

        entries.push({
            id: `${Date.now()}-${name}-${entries.length}`,
            name,
            source,
            date: world.date,
            time: world.time,
            location: truncateStatusText(world.location, 60),
            scene: truncateStatusText(world.scene, 100),
            reason,
            changes,
            deltas,
            stageChange,
            trend,
            before: {
                closeness: before.closeness,
                trust: before.trust,
                romance: before.romance,
                stage: before.stage,
            },
            after: {
                closeness: after.closeness,
                trust: after.trust,
                romance: after.romance,
                stage: after.stage,
            },
        });
    }

    state.relationshipLastSnapshot = cloneData(current);

    if (entries.length) {
        state.relationshipHistory = [
            ...(Array.isArray(state.relationshipHistory) ? state.relationshipHistory : []),
            ...entries,
        ].slice(-20);
    }

    await saveStateToMetadata();
    renderCurrentStatus();

    return entries.length > 0;
}

function findCurrentSceneCharacters() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};

    // v2.1.2起：MVU显式“当前在场人物”是最高且唯一权威来源。
    const sceneField = normalizeSceneCharactersField(world?.scene_characters);

    if (sceneField.present) {
        const unique = new Map();

        for (const rawName of sceneField.names) {
            const resolved = resolveRegisteredSceneCharacter(rawName);
            if (!resolved || unique.has(resolved)) continue;

            unique.set(resolved, {
                name: resolved,
                meta: CHARACTER_META[resolved],
                score: 100,
                reasons: ['当前在场'],
            });
        }

        return [...unique.values()];
    }

    // 兼容尚未升级MVU的旧聊天：
    // 只看当前持续场景、current_scene、以及最新一组用户/AI回复。
    // 不再扫描最近6条；攻略重点也绝不等于物理在场。
    const worldScene = String(world?.current_scene ?? '');
    const goal = state.sceneActive ? String(state.sceneGoal || '') : '';
    const currentNarrative = getStrictCurrentNarrativeText();

    const sources = [
        { text: goal, weight: 8, tag: '持续场景' },
        { text: worldScene, weight: 7, tag: '当前场景' },
        { text: currentNarrative, weight: 4, tag: '当前剧情' },
    ];

    const found = [];

    for (const [name, meta] of Object.entries(CHARACTER_META)) {
        let score = 0;
        const reasons = new Set();

        for (const source of sources) {
            if (!source.text) continue;

            const hit = (meta.aliases || [name]).some(alias =>
                alias && source.text.includes(alias)
            );

            if (hit) {
                score += source.weight;
                reasons.add(source.tag);
            }
        }

        if (score > 0) {
            found.push({
                name,
                meta,
                score,
                reasons: [...reasons],
            });
        }
    }

    return found
        .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'zh-CN'))
        .slice(0, 8);
}

function currentCharacterRelationBadge(name) {
    if (!HEROINES.includes(name)) return '';

    const stat = getLatestStatData() || {};
    const rel = stat?.[`${name}关系`] || {};

    const stage = rel.relationship_stage ?? '陌生';
    const c = clamp100(rel.closeness ?? 0);
    const t = clamp100(rel.trust ?? 0);
    const r = clamp100(rel.romance ?? 0);

    return `${stage} · 亲${c} 信${t} 恋${r}`;
}

function renderCurrentPeoplePanel() {
    const host = document.getElementById('hibiya-current-people');
    const countEl = document.getElementById('hibiya-current-people-count');
    if (!host) return;

    const people = findCurrentSceneCharacters();

    if (countEl) {
        countEl.textContent = `${people.length}人`;
    }

    if (!people.length) {
        host.innerHTML = `
            <div class="hibiya-current-empty">
                当前镜头中暂未识别到实际在场的已登记重要角色。
            </div>
        `;
        return;
    }

    host.innerHTML = people.map(person => {
        const badge = currentCharacterRelationBadge(person.name);
        const reason = person.reasons.join(' · ');

        return `
            <article class="hibiya-current-person">
                <div class="hibiya-current-person-top">
                    <strong>${esc(person.name)}</strong>
                    <span>${esc(reason)}</span>
                </div>
                <div class="hibiya-current-person-role">${esc(person.meta.role)}</div>
                ${badge ? `<div class="hibiya-current-person-rel">${esc(badge)}</div>` : ''}
            </article>
        `;
    }).join('');
}

function normalizeHistoryDeltas(entry) {
    if (Array.isArray(entry?.deltas) && entry.deltas.length) {
        return entry.deltas.filter(Boolean);
    }

    // 兼容 v2.1.0 已保存的旧字符串历史。
    const results = [];
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];

    for (const text of changes) {
        const match = String(text).match(
            /^(亲近|信任|恋爱)\s+(-?\d+(?:\.\d+)?)→(-?\d+(?:\.\d+)?)\s+\(([+-]?\d+(?:\.\d+)?)\)$/
        );

        if (!match) continue;

        const label = match[1];
        const before = Number(match[2]);
        const after = Number(match[3]);
        const delta = Number(match[4]);

        results.push({
            key:
                label === '亲近'
                    ? 'closeness'
                    : label === '信任'
                        ? 'trust'
                        : 'romance',
            label,
            before,
            after,
            delta,
            direction: delta > 0 ? 'up' : 'down',
        });
    }

    return results;
}

function normalizeHistoryStageChange(entry) {
    if (entry?.stageChange?.before || entry?.stageChange?.after) {
        return {
            before: entry.stageChange.before || '—',
            after: entry.stageChange.after || '—',
        };
    }

    const changes = Array.isArray(entry?.changes) ? entry.changes : [];

    for (const text of changes) {
        const match = String(text).match(/^阶段\s+(.+?)→(.+)$/);
        if (match) {
            return {
                before: match[1],
                after: match[2],
            };
        }
    }

    return null;
}

function renderRelationDeltaChip(delta) {
    if (!delta) return '';

    const up = delta.direction === 'up';
    const sign = delta.delta > 0 ? '+' : '';
    const arrow = up ? '↑' : '↓';
    const cls = up ? 'is-up' : 'is-down';

    return `
        <span class="hibiya-rel-delta ${cls}">
            <span class="hibiya-rel-delta-label">${esc(delta.label)}</span>
            <span class="hibiya-rel-delta-values">${delta.before}→${delta.after}</span>
            <strong>${sign}${delta.delta}</strong>
            <span class="hibiya-rel-delta-arrow" aria-hidden="true">${arrow}</span>
        </span>
    `;
}

function renderStageChangeChip(stageChange) {
    if (!stageChange) return '';

    return `
        <div class="hibiya-stage-change">
            <span>关系阶段</span>
            <strong>${esc(stageChange.before)}</strong>
            <b>→</b>
            <strong>${esc(stageChange.after)}</strong>
        </div>
    `;
}

function renderRelationshipHistory() {
    const host = document.getElementById('hibiya-relation-history');
    const countEl = document.getElementById('hibiya-history-count');
    if (!host) return;

    const history = Array.isArray(state.relationshipHistory)
        ? [...state.relationshipHistory].reverse()
        : [];

    if (countEl) countEl.textContent = `${history.length}条`;

    if (!history.length) {
        host.innerHTML = `
            <div class="hibiya-current-empty">
                暂无关系变化记录。第一次读取当前MVU只会建立比较基线，不会把既有数值误记成“本轮变化”。
            </div>
        `;
        return;
    }

    host.innerHTML = history.map(entry => {
        const when = [entry.date, entry.time].filter(Boolean).join(' ');
        const deltas = normalizeHistoryDeltas(entry);
        const stageChange = normalizeHistoryStageChange(entry);

        const trend =
            entry?.trend?.kind
                ? entry.trend
                : relationshipTrendSummary(deltas, !!stageChange);

        const deltaHtml = deltas.length
            ? `<div class="hibiya-history-deltas">${deltas.map(renderRelationDeltaChip).join('')}</div>`
            : '';

        const stageHtml = renderStageChangeChip(stageChange);

        return `
            <article class="hibiya-history-item" data-trend="${esc(trend.kind)}">
                <div class="hibiya-history-head">
                    <div class="hibiya-history-title">
                        <strong>${esc(entry.name)}</strong>
                        <span class="hibiya-history-trend is-${esc(trend.kind)}">${esc(trend.label)}</span>
                    </div>
                    <span class="hibiya-history-source">${esc(entry.source || '剧情')}</span>
                </div>

                ${when ? `<div class="hibiya-history-time">${esc(when)}</div>` : ''}

                ${deltaHtml}
                ${stageHtml}

                <div class="hibiya-history-reason">
                    <span>原因</span>
                    <p>${esc(entry.reason || entry.scene || '本轮剧情互动')}</p>
                </div>
            </article>
        `;
    }).join('');
}

function countVisibleDialogueSpans(text) {
    const source = String(text || '').replace(/<!--HIBIYA_[\s\S]*?-->/g, '');
    const matches = source.match(/「[^」]{1,240}」|『[^』]{1,240}』|“[^”]{1,240}”/g);
    return Array.isArray(matches) ? matches.length : 0;
}

function deriveLiveConversationScene(stat = getLatestStatData() || {}) {
    const world = stat?.世界状态 || {};
    const current = String(world.current_scene || '').trim();
    const field = normalizeSceneCharactersField(world.scene_characters);
    if (!field.present || !field.names.length) return '';

    const names = [...new Set(field.names.map(resolveRegisteredSceneCharacter).filter(Boolean))];
    if (!names.length) return '';

    const recent = getStrictCurrentNarrativeText();
    if (countVisibleDialogueSpans(recent) < 2) return '';

    // 比赛、正式训练、上课等“活动本体”即使有对白，也不应被粗暴改成纯聊天标签。
    if (/(比赛|训练|上课|课堂|课程|考试)/.test(current) && !/(整理房间|收拾房间|整理行李|搬入|放行李|换衣|等待|独处|自由行动)/.test(current)) return '';

    // 只修复明显已经完成却仍挂着的旧动作标签；普通明确活动标签不乱改。
    const staleAction = /(搬入|整理房间|收拾房间|整理行李|收拾行李|放行李|换衣|等待|独处|自由行动|刚到|抵达|进门)/;
    if (current && !staleAction.test(current)) return '';

    return `与${names.join('、')}交谈`;
}

async function reconcileObviousStaleCurrentScene() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};
    const candidate = deriveLiveConversationScene(stat);
    if (!candidate || candidate === String(world.current_scene || '').trim()) return false;
    const ok = await updateMvu({ '世界状态.current_scene': candidate });
    if (ok) console.info(`[${EXT}] stale current_scene reconciled -> ${candidate}`);
    return ok;
}

function currentSceneDisplayText(stat = getLatestStatData() || {}) {
    if (state.sceneActive && state.sceneGoal) return `持续场景：${state.sceneGoal}`;
    return deriveLiveConversationScene(stat) || String(stat?.世界状态?.current_scene ?? '—');
}

function currentAutomaticTimeEnvironmentSnapshot(stat = getLatestStatData() || {}) {
    const world = stat?.世界状态 || {};
    const clock = strictWorldClock(world);
    if (!clock) return null;
    const autoEnv = deriveNaturalEnvironment(stat, clock, { elapsedMinutes: 0, forceWeatherRefresh: false });
    return {
        date: clock.date,
        time: clock.time,
        weekday: weekdayZhFromDate(clock.date),
        season: String(autoEnv.season || ''),
        season_phase: String(autoEnv.season_phase || ''),
        weather: String(autoEnv.weather || ''),
        temperature_c: String(autoEnv.temperature_c ?? ''),
        sunrise: String(autoEnv.sunrise || ''),
        sunset: String(autoEnv.sunset || ''),
        daylight_phase: String(autoEnv.daylight_phase || ''),
    };
}

function setCurrentStatusEditorValues(snapshot) {
    if (!snapshot) return;
    const assign = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value == null ? '' : String(value);
    };
    assign('hibiya-manual-current-date', snapshot.date);
    assign('hibiya-manual-current-time', snapshot.time);
    assign('hibiya-manual-season', snapshot.season);
    assign('hibiya-manual-weather', snapshot.weather);
    assign('hibiya-manual-temperature', snapshot.temperature_c);
    assign('hibiya-manual-daylight', snapshot.daylight_phase);
    assign('hibiya-manual-sunrise', snapshot.sunrise);
    assign('hibiya-manual-sunset', snapshot.sunset);
    assign('hibiya-manual-season-phase', snapshot.season_phase);
}

function currentStatusEditorValues() {
    const value = id => String(document.getElementById(id)?.value ?? '').trim();
    return {
        date: value('hibiya-manual-current-date'),
        time: value('hibiya-manual-current-time'),
        season: value('hibiya-manual-season'),
        weather: value('hibiya-manual-weather'),
        temperature_c: value('hibiya-manual-temperature'),
        daylight_phase: value('hibiya-manual-daylight'),
        sunrise: value('hibiya-manual-sunrise'),
        sunset: value('hibiya-manual-sunset'),
        season_phase: value('hibiya-manual-season-phase'),
    };
}

function setCurrentStatusEditorOpen(open) {
    const editor = document.getElementById('hibiya-current-time-editor');
    if (!editor) return;
    editor.hidden = !open;
    document.getElementById('hibiya-current-time-edit')?.classList.toggle('is-active', !!open);
    if (open) setCurrentStatusEditorValues(currentAutomaticTimeEnvironmentSnapshot());
}

function recalcCurrentEditorEnvironment() {
    const values = currentStatusEditorValues();
    const clock = strictWorldClock({ date: values.date, time: values.time });
    if (!clock) {
        notify('请先填写有效的日期和时间。', 'warning');
        return;
    }
    const stat = cloneData(getLatestStatData() || {});
    if (!stat.世界状态) stat.世界状态 = {};
    stat.世界状态.date = clock.date;
    stat.世界状态.time = clock.time;
    const env = deriveNaturalEnvironment(stat, clock, { elapsedMinutes: 0, forceWeatherRefresh: false });
    setCurrentStatusEditorValues({ ...values, ...env, date: clock.date, time: clock.time });
}

async function saveManualCurrentTimeEnvironment() {
    const values = currentStatusEditorValues();
    const clock = strictWorldClock({ date: values.date, time: values.time });
    if (!clock) {
        notify('日期或时间格式无效。', 'warning');
        return false;
    }
    if (!values.season || !values.weather || !values.daylight_phase) {
        notify('季节、天气和天色阶段不能为空。', 'warning');
        return false;
    }
    const temperature = Number(values.temperature_c);
    const paths = {
        '世界状态.date': clock.date,
        '世界状态.weekday': weekdayZhFromDate(clock.date),
        '世界状态.time': clock.time,
        '自然环境.season': values.season,
        '自然环境.season_phase': values.season_phase,
        '自然环境.weather': values.weather,
        '自然环境.temperature_c': Number.isFinite(temperature) ? String(Math.round(temperature)) : '',
        '自然环境.sunrise': values.sunrise,
        '自然环境.sunset': values.sunset,
        '自然环境.daylight_phase': values.daylight_phase,
        '自然环境.weather_date': clock.date,
        '自然环境.weather_since': `${clock.date} ${clock.time}`,
        '自然环境.weather_source': '玩家手动校正',
    };
    // 先让所有旧的延迟读回任务失效，避免保存成功后被几秒前的 fallback 覆盖。
    worldClockWriteRevision += 1;
    const ok = await updateMvu(paths);
    if (!ok) return false;

    state.timeCommittedOverride = {
        date: clock.date,
        weekday: weekdayZhFromDate(clock.date),
        time: clock.time,
        location: String((getRawLatestStatData()?.世界状态 || {}).location || '').trim(),
        environment: {
            season: values.season, season_phase: values.season_phase, weather: values.weather,
            temperature_c: Number.isFinite(temperature) ? String(Math.round(temperature)) : '',
            sunrise: values.sunrise, sunset: values.sunset, daylight_phase: values.daylight_phase,
            weather_date: clock.date, weather_since: `${clock.date} ${clock.time}`, weather_source: '玩家手动校正',
        },
        reason: 'manual-current-status',
        committedAt: Date.now(),
    };

    state.timeAnomaly = null;
    state.timePendingTransaction = null;
    state.timeLastCorrection = {
        source: 'manual-current-status',
        correctedAt: Date.now(),
        appliedMinutes: 0,
        finalTime: clock.time,
    };
    // updateMvu 在部分 MVU 版本中异步落盘；不能立刻反读，否则可能把旧日期/时间
    // 又保存成 lastTrustedWorldState。直接以本次已验证的玩家输入建立可信快照。
    const latestStat = getLatestStatData() || {};
    const latestWorld = latestStat?.世界状态 || {};
    state.lastTrustedWorldState = {
        date: clock.date,
        weekday: weekdayZhFromDate(clock.date),
        time: clock.time,
        location: String(latestWorld.location || '').trim(),
        currentScene: String(latestWorld.current_scene || '').trim(),
        source: 'manual-current-status',
        narrativeCount: getNarrativeChatMessageCount(),
        savedAt: Date.now(),
    };
    await saveStateToMetadata();
    await applyPersistentPrompt();
    setCurrentStatusEditorOpen(false);
    renderCurrentStatus();
    renderWorldStatus();
    notify(`已手动校正当前时间为 ${clock.date} ${clock.time}，后续继续自动推进。`, 'success');
    return true;
}

function renderCurrentStatus() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};

    const timeEl = document.getElementById('hibiya-current-time');
    const placeEl = document.getElementById('hibiya-current-place');
    const sceneEl = document.getElementById('hibiya-current-scene-summary');

    if (timeEl) {
        timeEl.textContent = [world.date, world.weekday, world.time]
            .filter(Boolean)
            .join(' · ') || '—';
    }

    if (placeEl) {
        placeEl.textContent = String(world.location ?? '—');
    }

    if (sceneEl) {
        sceneEl.textContent = currentSceneDisplayText(stat);
    }

    renderCurrentPeoplePanel();
    renderRelationshipHistory();
    renderTimeEnvironmentSummary();
}


// ============================================================
// v2.2 篮球控制
// ============================================================

let basketballDataDirty = false;
let basketballTournamentDirty = false;
let tournamentEditorOriginalCompetition = '';
let basketballPlayDirty = false;
let basketballDataHasSavedSnapshot = false;
let basketballPlayHasSavedPreset = false;

function nonNegativeInt(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.round(n));
}


function clampInt(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, Math.round(n)));
}

function parseWorldDateTime(stat) {
    const world = stat?.世界状态 || {};
    const date = String(world.date || '').trim();
    const time = String(world.time || '').trim();

    const dm = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = time.match(/^(\d{1,2}):(\d{2})/);

    if (!dm || !tm) return null;

    return new Date(
        Number(dm[1]),
        Number(dm[2]) - 1,
        Number(dm[3]),
        Number(tm[1]),
        Number(tm[2]),
        0,
        0
    );
}

function parseMatchDateTime(tournament) {
    const date = String(tournament?.next_match_date || '').trim();
    const time = String(tournament?.next_match_time || '').trim();

    const dm = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = time.match(/^(\d{1,2}):(\d{2})$/);

    if (!dm || !tm) return null;

    return new Date(
        Number(dm[1]),
        Number(dm[2]) - 1,
        Number(dm[3]),
        Number(tm[1]),
        Number(tm[2]),
        0,
        0
    );
}

function formatDurationMs(ms) {
    const safe = Math.max(0, Math.floor(ms / 60000));
    const days = Math.floor(safe / (24 * 60));
    const hours = Math.floor((safe % (24 * 60)) / 60);
    const minutes = safe % 60;
    return `${days}天 ${hours}小时 ${minutes}分钟`;
}

function getBasketballLockState(view = getBasketballViewState()) {
    const active = !!view.active;
    const pending = !!state.basketballStartPending;
    const ending = !!state.basketballEnding;

    return {
        active,
        pending,
        ending,
        matchControlsEnabled: active && !ending,

        // v2.7.1：
        // pending不再有资格把“开始比赛”永久锁死。
        // 新版开始按钮会直接建立正式比赛状态，因此只要尚未active就允许重新开始。
        startEnabled:
            !active &&
            !ending &&
            String(view.tournament?.status || '') !== '晋级' &&
            !isCompetitionActuallyBlocked(
                String(view.tournament?.competition || view.competition || ''),
                view.tournament
            ),
        endEnabled: active && !ending,
    };
}

function setControlDisabled(el, disabled) {
    if (!el) return;
    el.disabled = !!disabled;
    el.classList.toggle('is-cooled', !!disabled);
}

function randomUnit() {
    try {
        if (window.crypto?.getRandomValues) {
            const arr = new Uint32Array(1);
            window.crypto.getRandomValues(arr);
            return arr[0] / 4294967296;
        }
    } catch {}
    return Math.random();
}

function parseQuarterIndex(period) {
    const text = String(period || '').trim();

    if (/第一节|第1节|Q1|1Q/i.test(text)) return 1;
    if (/第二节|第2节|Q2|2Q/i.test(text)) return 2;
    if (/第三节|第3节|Q3|3Q/i.test(text)) return 3;
    if (/第四节|第4节|Q4|4Q/i.test(text)) return 4;
    if (/加时|OT/i.test(text)) return 5;

    return null;
}

function parseClockMinutes(clock) {
    const text = String(clock || '').trim();
    const match = text.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;

    return Number(match[1]) + Number(match[2]) / 60;
}

function estimateRemainingMinutes(match) {
    const quarter = parseQuarterIndex(match?.period);
    const clock = parseClockMinutes(match?.clock);

    if (quarter === 5) {
        return clock ?? 2.5;
    }

    if (quarter && clock !== null) {
        return Math.max(0, (4 - quarter) * 10 + clock);
    }

    // 如果MVU还没有精确节次/时钟，按半场左右作为中性估计。
    return 20;
}

function estimateHibiyaWinProbability(match) {
    const h = nonNegativeInt(match?.hibiya_score ?? 0);
    const o = nonNegativeInt(match?.opponent_score ?? 0);
    const diff = h - o;
    const remaining = estimateRemainingMinutes(match);
    const stamina = clampInt(match?.player_stamina ?? 98, 0, 100);

    // 时间越少，当前分差的影响越大。
    // 半场左右落后20分约为15%左右，符合本项目导演自动模拟的参考尺度。
    const scale = Math.max(2.8, 3 + remaining * 0.425);
    let logit = diff / scale;

    // 陈予哲体能只作为轻微修正，不让主角一个人的体能覆盖球队整体局势。
    logit += ((stamina - 50) / 50) * 0.22;

    let p = 1 / (1 + Math.exp(-logit));

    // 永远保留极小的爆冷/翻车概率。
    p = Math.max(0.005, Math.min(0.995, p));

    return {
        probability: p,
        remainingMinutes: remaining,
        scoreDiff: diff,
    };
}

function basketballStartPromptText(view) {
    const now = parseWorldDateTime(view.stat);
    const target = parseMatchDateTime(view.tournament);

    if (!target) {
        return {
            title: '进入本场比赛',
            message:
                '当前赛事还没有设置精确开赛时间。是否跳过中间非必要剧情，直接推进到本场比赛即将开始的节点？',
            durationText: '开赛时间未精确设定',
        };
    }

    if (!now) {
        return {
            title: '进入本场比赛',
            message:
                '无法从当前MVU读取完整世界时间。是否仍然直接推进到本场比赛即将开始的节点？',
            durationText: '当前时间无法计算',
        };
    }

    const diff = target.getTime() - now.getTime();

    if (diff > 0) {
        const durationText = formatDurationMs(diff);
        return {
            title: '进入本场比赛',
            durationText: `距离比赛开始还有 ${durationText}`,
            message:
                `距离本场比赛开始还有 ${durationText}。是否跳过中间剧情，直接进入本场比赛？`,
        };
    }

    return {
        title: '进入本场比赛',
        durationText: '已到或超过计划开赛时间',
        message:
            '当前世界时间已经到达或超过本场计划开赛时间。是否直接推进到本场比赛开始节点？',
    };
}

function showBasketballConfirm({title, badge = '', message, yesText = '是', noText = '否'}) {
    return new Promise(resolve => {
        const modal = document.getElementById('hibiya-bball-confirm-modal');
        const titleEl = document.getElementById('hibiya-bball-confirm-title');
        const badgeEl = document.getElementById('hibiya-bball-confirm-badge');
        const textEl = document.getElementById('hibiya-bball-confirm-text');
        const yesBtn = document.getElementById('hibiya-bball-confirm-yes');
        const noBtn = document.getElementById('hibiya-bball-confirm-no');

        if (!modal || !titleEl || !textEl || !yesBtn || !noBtn) {
            resolve(window.confirm(message));
            return;
        }

        titleEl.textContent = title || '确认';
        textEl.textContent = message || '';
        badgeEl.textContent = badge || '';
        badgeEl.hidden = !badge;

        yesBtn.textContent = yesText;
        noBtn.textContent = noText;

        modal.hidden = false;

        let settled = false;

        const finish = value => {
            if (settled) return;
            settled = true;
            modal.hidden = true;
            yesBtn.removeEventListener('click', onYes);
            noBtn.removeEventListener('click', onNo);
            resolve(value);
        };

        const onYes = () => finish(true);
        const onNo = () => finish(false);

        yesBtn.addEventListener('click', onYes);
        noBtn.addEventListener('click', onNo);
    });
}


function chineseWeekdayFromDate(dateText) {
    const match = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return '';

    const d = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    );

    return ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][d.getDay()];
}

function resolveDirectStartWorldTime(view) {
    const stat = view.stat || {};
    const world = stat?.世界状态 || {};

    const currentDate = String(world.date || '').trim();
    const currentTime = String(world.time || '').trim();

    const targetDate =
        String(view.tournament?.next_match_date || '').trim();
    const targetTime =
        String(view.tournament?.next_match_time || '').trim();

    const now = parseWorldDateTime(stat);
    const target = parseMatchDateTime(view.tournament);

    // 只有计划开赛时间确实在未来时才向前跳。
    // 如果已到/超过开赛时间，绝不把世界时间倒退。
    if (target && now && target.getTime() > now.getTime()) {
        return {
            date: targetDate,
            time: targetTime,
            weekday: chineseWeekdayFromDate(targetDate),
            skippedForward: true,
        };
    }

    // 当前MVU缺少完整时间时，但赛事已经有明确日期/时间，
    // 也允许直接进入该计划开赛节点。
    if ((!now) && targetDate && targetTime) {
        return {
            date: targetDate,
            time: targetTime,
            weekday: chineseWeekdayFromDate(targetDate),
            skippedForward: true,
        };
    }

    return {
        date: currentDate,
        time: currentTime,
        weekday: String(world.weekday || '').trim(),
        skippedForward: false,
    };
}

function buildFreshBasketballLedgerForDirectStart(view) {
    return {
        matchKey: basketballMatchKey(view),
        ledgerId: `match-${Date.now()}`,
        competition: view.competition,
        round: view.round,
        opponent: view.opponent,
        active: true,
        adoptedExistingMatch: false,
        values: {
            hibiya_score: 0,
            opponent_score: 0,
            player_points: 0,
            player_rebounds: 0,
            player_assists: 0,
            player_steals: 0,
            player_blocks: 0,
            player_turnovers: 0,
            player_fouls: 0,
            player_stamina: 98,
        },
        manualSnapshot: null,
        updatedAt: Date.now(),
    };
}

async function enterBasketballMatchImmediately(view) {
    const resolvedTime = resolveDirectStartWorldTime(view);

    const competition = String(view.competition || '当前赛事');
    const round =
        String(view.round || '第一轮') === '无'
            ? '第一轮'
            : String(view.round || '第一轮');
    const opponent = String(view.opponent || '当前对手');

    const matchType =
        competition.includes('练习')
            ? '练习赛'
            : competition.includes('队内')
                ? '队内对抗'
                : '正式比赛';

    const paths = {
        '当前比赛状态.active': true,
        '当前比赛状态.competition': competition,
        '当前比赛状态.match_type': matchType,
        '当前比赛状态.round': round,
        '当前比赛状态.result': '进行中',
        '当前比赛状态.opponent': opponent,
        '当前比赛状态.period': '第一节',
        '当前比赛状态.clock': '10:00',
        '当前比赛状态.hibiya_score': 0,
        '当前比赛状态.opponent_score': 0,
        '当前比赛状态.player_points': 0,
        '当前比赛状态.player_rebounds': 0,
        '当前比赛状态.player_assists': 0,
        '当前比赛状态.player_steals': 0,
        '当前比赛状态.player_blocks': 0,
        '当前比赛状态.player_turnovers': 0,
        '当前比赛状态.player_fouls': 0,
        '当前比赛状态.player_stamina': 98,
        '当前比赛状态.match_notes': '比赛已正式开始，从第一节10:00、0:0开始。',

        '篮球赛事状态.competition': competition,
        '篮球赛事状态.round': round,
        '篮球赛事状态.opponent': opponent,
        '篮球赛事状态.opponent_locked': true,
        '篮球赛事状态.status': '比赛中',

        '陈予哲当前状态.basketball_status':
            `${competition} ${round} vs ${opponent}，比赛进行中`,

        '世界状态.current_scene':
            `${competition} · ${round}：日比谷高校 vs ${opponent}，第一节比赛正式开始`,
    };

    if (resolvedTime.date) {
        paths['世界状态.date'] = resolvedTime.date;
    }
    if (resolvedTime.time) {
        paths['世界状态.time'] = resolvedTime.time;
    }
    if (resolvedTime.weekday) {
        paths['世界状态.weekday'] = resolvedTime.weekday;
    }

    const ok = await updateMvu(paths);
    if (!ok) return false;
    await syncNaturalEnvironmentToLatestMvu('basketball-match-start');

    // 开始按钮本身就是正式开赛动作，不再等待AI把active改成true。
    state.basketballStartPending = false;
    state.basketballEnding = false;
    state.basketballOutcomeTarget = null;
    state.basketballProcessedEvents = [];

    ensureTournamentCurrentRun(
        getBasketballViewState()
    );

    state.basketballPostgamePreview = null;

    state.basketballPostgameCustomStats = {
        player_points: 0,
        player_rebounds: 0,
        player_assists: 0,
        player_steals: 0,
        player_blocks: 0,
        player_turnovers: 0,
        player_fouls: 0,
        player_stamina: 40,
    };

    const refreshedView = getBasketballViewState();

    state.basketballLedger = {
        ...buildFreshBasketballLedgerForDirectStart({
            ...view,
            active: true,
            competition,
            round,
            opponent,
        }),
        matchKey: `${competition}||${round}||${opponent}`,
    };

    basketballDataDirty = false;
    basketballPlayDirty = false;
    basketballDataHasSavedSnapshot = true;

    await saveStateToMetadata();
    await applyPersistentPrompt();

    renderBasketballControl(true);
    renderCurrentStatus();
    renderWorldStatus();

    notify('本场比赛已直接开始，比赛内控制已解锁。', 'success');

    return {
        ok: true,
        competition,
        round,
        opponent,
        resolvedTime,
    };
}

async function requestStartBasketballMatch() {
    const conflict = directorOneShotConflictReason({ source: 'basketball' });
    if (conflict) { notify(conflict, 'warning'); return false; }
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('请先退出女主幕后视角再直接开始正式比赛，避免比赛时间跳转覆盖主角返回锚点。', 'warning');
        return false;
    }
    if (state.sceneActive && !state.sceneClosing) {
        notify('当前有持续场景锁定。直接开始比赛会跳转时间，请先结束当前持续场景。', 'warning');
        return false;
    }
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.startEnabled) {
        notify('当前比赛已经开始或正在结束，不能重复开始。', 'warning');
        return false;
    }

    if (!view.opponent || view.opponent === '无') {
        notify('请先在赛事信息中确定并锁定本场对手。', 'warning');
        return false;
    }

    const info = basketballStartPromptText(view);

    const accepted = await showBasketballConfirm({
        title: info.title,
        badge: info.durationText,
        message:
            `${info.message}\n\n` +
            `选择“是”后，系统会直接把世界推进到正式开球时点，并立刻进入第一节10:00、0:0；不会再停在赛前等待哨声。`,
        yesText: '是，直接开始比赛',
        noText: '否，继续当前剧情',
    });

    if (!accepted) {
        // 兼容旧版本曾经遗留的pending锁。
        if (state.basketballStartPending) {
            state.basketballStartPending = false;
            await saveStateToMetadata();
            renderBasketballControl(true);
        }
        return false;
    }

    // 先清掉旧版本可能遗留的pending死锁。
    state.basketballStartPending = false;
    await saveStateToMetadata();

    const started = await enterBasketballMatchImmediately(view);
    if (!started) {
        state.basketballStartPending = false;
        await saveStateToMetadata();
        renderBasketballControl(true);
        notify('直接开始比赛时写入MVU失败，开始按钮已恢复可用。', 'error');
        return false;
    }

    // 此时比赛已经是active=true。
    // AI只负责从“已经正式开赛”后的第一个回合开始写，禁止再次赛前拖延。
    await executeOneShot(
        `【比赛已经正式开始｜禁止再次等待开赛】` +
        `导演台已经完成时间跳转、正式开球和比赛状态初始化。` +
        `当前赛事：${started.competition}；轮次：${started.round}；对手：${started.opponent}。` +
        `现在的客观事实是：第一节10:00，日比谷0:0对手，比赛已经正式计时。` +
        `下一段正文必须直接从开球后的第一个实际比赛回合继续。` +
        `禁止再写“哨声还没响”“裁判仍未开球”“双方继续等待”“赛前准备”“再等一下”或重新经历跳球前流程。` +
        `可以用一句极短的“哨声响起/球被抛起”作为开场连接，但同一回复必须马上进入实际持球、跑位、攻防回合。` +
        `当前比赛状态.active已经是true，不得改回false，除非比赛真正终场。`,
        true,
        { source: 'basketballStart', timePolicy: 'basketball_clock' }
    );

    return true;
}


function normalizeBasketballClock(value, period = '第一节') {
    const text = String(value || '').trim();
    const match = text.match(/^(\d{1,2}):([0-5]\d)$/);

    if (!match) return null;

    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    const isOvertime = String(period || '').includes('加时');
    const maxMinutes = isOvertime ? 5 : 10;

    if (minutes < 0 || minutes > maxMinutes) return null;
    if (minutes === maxMinutes && seconds !== 0) return null;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function readBasketballSnapshotEditor() {
    const period =
        String(document.getElementById('hibiya-edit-match-period')?.value || '第一节');

    const rawClock =
        String(document.getElementById('hibiya-edit-match-clock')?.value || '').trim();

    const clock = normalizeBasketballClock(rawClock, period);

    return {
        period,
        rawClock,
        clock,
        hibiya_score:
            nonNegativeInt(document.getElementById('hibiya-edit-hibiya-score')?.value),
        opponent_score:
            nonNegativeInt(document.getElementById('hibiya-edit-opponent-score')?.value),
        player_points:
            nonNegativeInt(document.getElementById('hibiya-edit-player-points')?.value),
        player_rebounds:
            nonNegativeInt(document.getElementById('hibiya-edit-player-rebounds')?.value),
        player_assists:
            nonNegativeInt(document.getElementById('hibiya-edit-player-assists')?.value),
        player_steals:
            nonNegativeInt(document.getElementById('hibiya-edit-player-steals')?.value),
        player_blocks:
            nonNegativeInt(document.getElementById('hibiya-edit-player-blocks')?.value),
        player_turnovers:
            nonNegativeInt(document.getElementById('hibiya-edit-player-turnovers')?.value),
        player_fouls:
            nonNegativeInt(document.getElementById('hibiya-edit-player-fouls')?.value),
        player_stamina:
            clampInt(document.getElementById('hibiya-edit-player-stamina')?.value, 0, 100),
    };
}

function currentSavedBasketballSnapshot(view = getBasketballViewState()) {
    const ledger = state.basketballLedger;
    const stored = ledger?.manualSnapshot;

    if (stored && typeof stored === 'object') {
        return cloneData(stored);
    }

    const authoritative = getAuthoritativeBasketballValues(view);
    const period = String(view.match?.period || '第一节');

    return {
        period,
        clock:
            normalizeBasketballClock(view.match?.clock || '10:00', period) ||
            (period.includes('加时') ? '05:00' : '10:00'),
        ...cloneData(authoritative),
        savedAt: null,
    };
}

function buildBasketballSnapshotPrompt(snapshot, view) {
    const score =
        `日比谷 ${nonNegativeInt(snapshot.hibiya_score)} : ` +
        `${nonNegativeInt(snapshot.opponent_score)} ${view.opponent || '对手'}`;

    const stats =
        `${nonNegativeInt(snapshot.player_points)}分 ` +
        `${nonNegativeInt(snapshot.player_rebounds)}板 ` +
        `${nonNegativeInt(snapshot.player_assists)}助 ` +
        `${nonNegativeInt(snapshot.player_steals)}断 ` +
        `${nonNegativeInt(snapshot.player_blocks)}帽 ` +
        `${nonNegativeInt(snapshot.player_turnovers)}失误 ` +
        `${nonNegativeInt(snapshot.player_fouls)}犯规`;

    return [
        '【硬性比赛快照｜只从这一刻之后继续】',
        `当前节次：${snapshot.period}`,
        `比赛剩余时间：${snapshot.clock}`,
        `当前比分：${score}`,
        `陈予哲当前累计数据：${stats}；体能${clampInt(snapshot.player_stamina ?? 98,0,100)}/100。`,
        '',
        '【最高优先级约束】',
        '- 上述快照代表此前整场比赛已经真实发生完毕。不要解释、回放、补演或重新模拟这些分数和统计是怎么产生的。',
        '- 下一段正文只能从这个快照所在的下一瞬间向后继续，绝对禁止重新回到比赛开场、跳球、之前节次或任何更早比赛节点。',
        `- 在新的有效得分真正发生以前，正文若出现明确比分，第一处及之后都必须保持为“${score}”。`,
        '- 禁止输出任何与当前快照不一致的具体比分，也禁止引用旧聊天中曾经出现过的历史比分数字。',
        `- 当前节次必须是“${snapshot.period}”，当前计时基线必须是“${snapshot.clock}”；不得擅自退回更早节次或更早比赛节点。`,
        '- 比赛时钟可以正常向下推进，也可以因合理剧情压缩推进到更晚的比赛时点，但绝对不能倒退。',
        '- 已存在的PTS/REB/AST/STL/BLK/TOV/PF属于历史累计值。本轮没有新增对应事件时必须原样保留。',
        '- 新发生的篮球事件只通过本轮HIBIYA_BBALL_DELTA报告新增量，由导演台单写入账本做加法；不要自行重算累计总数。',
        '- 正文不得提到快照、导演台、MVU、账本、DELTA或这些后台规则。',
    ].join('\n');
}

async function runBasketballDataFromSavedFacts() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('只有比赛进行中才能运行比赛快照。', 'warning');
        return false;
    }

    if (basketballDataDirty) {
        notify('当前比赛快照有未保存修改，请先点“保存”。', 'warning');
        return false;
    }

    const snapshot = currentSavedBasketballSnapshot(view);

    if (!snapshot?.savedAt) {
        notify('请先保存一次节次、比赛时间、比分和个人数据，再点击运行。', 'warning');
        return false;
    }

    const normalizedClock =
        normalizeBasketballClock(snapshot.clock, snapshot.period);

    if (!normalizedClock) {
        notify('保存的比赛时间无效，请重新填写并保存。', 'warning');
        return false;
    }

    snapshot.clock = normalizedClock;

    await executeOneShot(
        buildBasketballSnapshotPrompt(snapshot, view),
        true,
        { source: 'basketballSnapshot', timePolicy: 'basketball_clock' }
    );

    return true;
}

function resetBasketballDataEditor() {
    basketballDataDirty = false;
    renderBasketballControl(true);
    notify('比赛快照已恢复为当前权威账本与最新比赛时点。', 'info');
}

function readBasketballPlayEditor() {
    return {
        form: String(document.getElementById('hibiya-play-form')?.value || '手感正常'),
        offense: String(document.getElementById('hibiya-play-offense')?.value || '自动'),
        defense: String(document.getElementById('hibiya-play-defense')?.value || '自动'),
        guaranteed: !!document.getElementById('hibiya-play-guaranteed')?.checked,
    };
}

function writeBasketballPlayEditor(preset) {
    const setValue = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value;
    };

    setValue('hibiya-play-form', preset?.form || '手感正常');
    setValue('hibiya-play-offense', preset?.offense || '自动');
    setValue('hibiya-play-defense', preset?.defense || '自动');

    const toggle = document.getElementById('hibiya-play-guaranteed');
    if (toggle) toggle.checked = !!preset?.guaranteed;
}

async function saveBasketballPlayPreset() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('只有比赛进行中才能保存比赛编辑。', 'warning');
        return false;
    }

    state.basketballPlayPreset = {
        ...readBasketballPlayEditor(),
        savedAt: Date.now(),
    };

    basketballPlayDirty = false;
    basketballPlayHasSavedPreset = true;

    await saveStateToMetadata();
    renderBasketballControl(true);

    notify('比赛编辑配置已保存；点击“运行”才会执行一次。', 'success');
    return true;
}

function resetBasketballPlayEditor() {
    const preset = state.basketballPlayPreset?.savedAt
        ? state.basketballPlayPreset
        : DEFAULT_STATE.basketballPlayPreset;

    writeBasketballPlayEditor(preset);
    basketballPlayDirty = false;
    renderBasketballControl(true);
    notify('比赛编辑已恢复为最后保存配置。', 'info');
}


const GUARANTEED_AUTO_OFFENSE_RESULTS = [
    '陈予哲通过一次符合篮球统计标准的传球助攻队友完成得分',
    '日比谷通过陈予哲参与的合理团队配合制造高质量机会并完成得分；不要求陈予哲本人得分或获得助攻',
    '陈予哲利用合理个人进攻完成一次有效得分',
    '陈予哲通过持球吸引防守后把球处理到正确位置，最终由队友完成得分',
    '日比谷通过转换、掩护或无球配合完成一次成功进攻；陈予哲可以是发起、牵制或终结角色',
];

const GUARANTEED_AUTO_DEFENSE_RESULTS = [
    '日比谷形成高质量投篮干扰，并由本方控制防守篮板',
    '陈予哲或队友有效干扰对方传球路线，最终迫使对方失误并让日比谷获得球权',
    '日比谷通过合理夹击或轮转迫使对方仓促处理球，最终防守成功并获得球权',
    '陈予哲完成一次符合统计标准的抢断',
    '陈予哲完成一次合法盖帽，并由日比谷最终控制球权',
    '陈予哲成功卡位或干扰对方争抢篮板，最终由日比谷获得防守篮板；不要求该篮板记在陈予哲名下',
];

function pickRandomItem(items) {
    if (!Array.isArray(items) || !items.length) return '';
    const index = Math.floor(randomUnit() * items.length);
    return items[Math.max(0, Math.min(items.length - 1, index))];
}

function resolveGuaranteedAutoObjectives(preset) {
    if (!preset?.guaranteed) {
        return {offense: null, defense: null};
    }

    return {
        offense:
            preset.offense === '自动'
                ? pickRandomItem(GUARANTEED_AUTO_OFFENSE_RESULTS)
                : null,
        defense:
            preset.defense === '自动'
                ? pickRandomItem(GUARANTEED_AUTO_DEFENSE_RESULTS)
                : null,
    };
}

function buildPlayDirective(preset) {
    const guaranteed = !!preset.guaranteed;
    const autoObjectives = resolveGuaranteedAutoObjectives(preset);

    const statusRule =
        preset.form === '进入Zone形态'
            ? '陈予哲在本次执行过程中进入“Zone形态”：这里只指现实竞技中的极致心流——注意力高度集中、阅读比赛和动作衔接达到个人最佳区间；不得出现超能力、时间减速、突破身体上限或黑子篮球式Zone。'
            : `陈予哲本次执行的手感状态为“${preset.form}”，只影响合理命中/处理球表现，不改变其基础能力上限。`;

    let successRule;

    if (!guaranteed) {
        successRule =
            '作者未开启“100%成功”。进攻与防守选择都依据当前局面、能力、体能、对手和篮球常识进行真实概率判断，可以成功也可以失败；选择“自动”时由AI自由决定合理方式。';
    } else {
        const offenseTarget =
            preset.offense === '自动'
                ? `系统本次随机分配的成功进攻目标：${autoObjectives.offense}`
                : preset.offense === '助攻'
                    ? '成功进攻目标：陈予哲必须完成一次符合现实篮球统计标准的助攻，具体助攻方式不限'
                    : `成功进攻目标：所选“${preset.offense}”战术必须成功`;

        const defenseTarget =
            preset.defense === '自动'
                ? `系统本次随机分配的成功防守目标：${autoObjectives.defense}`
                : `成功防守目标：所选“${preset.defense}”必须成功`;

        successRule = [
            '作者已开启“100%成功”。本次进攻侧与防守侧两个目标都必须在同一段合理比赛因果中实现，不能只完成一个。',
            offenseTarget,
            defenseTarget,
        ].join('\n');
    }

    const assistRule =
        preset.offense === '助攻'
            ? '- “助攻”不限定具体方式：突破分球、挡拆传球、转换传球、传内、传外、高位策应等都可以；只有最终符合现实AST统计标准时才给陈予哲增加1次助攻。'
            : '- 团队进攻成功不等于陈予哲必须刷个人数据；只有真实符合统计标准时才增加得分、助攻等数据。';

    return [
        '【一次性比赛编辑｜只作用于接下来这一段比赛】',
        statusRule,
        `进攻战术：${preset.offense}`,
        `防守战术：${preset.defense}`,
        successRule,
        '- 进攻与防守指令彼此不冲突，可以安排在连续或相邻的攻防回合中，并由AI选择最自然的先后顺序。',
        '- 当进攻与防守都选择“自动”且开启100%成功时，系统分别随机分配一个成功进攻目标和一个成功防守目标；两者都必须实现。',
        '- “成功”不要求陈予哲本人一定得分、抢断、盖帽或拿篮板。可以通过助攻队友得分、牵制/传导让队友完成得分、高质量干扰后由队友收篮板、破坏传球迫使对方失误等方式实现团队成功。',
        assistRule,
        '- 100%成功不允许跳过篮球过程：仍需写出合理站位、传导、对抗、出手/防守与结果。',
        '- “传外/传内/高位策应/手递手”等战术成功只代表战术目的与传导有效实现，不自动等于队友必然命中；“造犯规”成功意味着真实造成对手犯规。',
        '- “干扰投篮”成功意味着形成高质量有效干扰；若本次100%要求防守侧成功，则最终必须产生对日比谷有利的实际防守结果，但不要求记成陈予哲个人抢断/盖帽。',
        '- 本指令执行一次后自动消费，不得在后续轮次自行重复。',
        '- 正文不得提到比赛编辑、100%成功、随机分配、导演命令或后台系统。'
    ].join('\n');
}

async function runBasketballPlayPreset() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('只有比赛进行中才能运行比赛编辑。', 'warning');
        return false;
    }

    if (basketballPlayDirty) {
        notify('当前比赛编辑有未保存修改，请先点“保存”。', 'warning');
        return false;
    }

    if (!state.basketballPlayPreset?.savedAt) {
        notify('请先保存比赛编辑配置。', 'warning');
        return false;
    }

    const preset = cloneData(state.basketballPlayPreset);

    await executeOneShot(
        buildPlayDirective(preset),
        true,
        { source: 'basketballPlay', timePolicy: 'basketball_clock' }
    );

    // 一次性：后台执行指令由 one-shot prompt 自动消费。
    // 但保存的UI配置保留，方便用户再次手动点击运行。
    return true;
}

function estimateAutomaticSimulation(view) {
    const authoritativeMatch = {
        ...view.match,
        ...getAuthoritativeBasketballValues(view),
    };
    const estimate = estimateHibiyaWinProbability(authoritativeMatch);
    const roll = randomUnit();
    const win = roll < estimate.probability;

    return {
        ...estimate,
        roll,
        result: win ? '胜' : '负',
    };
}

async function requestAutomaticEndBasketballMatch() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.endEnabled) {
        notify('当前没有可自动结束的进行中比赛。', 'warning');
        return false;
    }

    const previewState =
        postgamePreviewValidation(view);

    if (!previewState.ready) {
        notify(
            `${previewState.reason} 请先生成/修改并保存赛后个人数据。`,
            'warning'
        );
        return false;
    }

    const sim = estimateAutomaticSimulation(view);
    const percent = Math.round(sim.probability * 1000) / 10;
    const resultWord = sim.result === '胜' ? '日比谷获胜' : '日比谷失利';

    const accepted = await showBasketballConfirm({
        title: '自动模拟至终场',
        badge: `当前估算胜率 ${percent}%`,
        message:
            `将根据当前比分、剩余比赛时间与陈予哲体能抽取最终胜负。` +
            `本次随机结果已确定为“${resultWord}”。确认后会直接生成合理终场事实，并让AI压缩补写到终场。`,
        yesText: '是，模拟并结束比赛',
        noText: '否，继续比赛',
    });

    if (!accepted) return false;

    return finalizeBasketballResultImmediately(sim.result, 'auto_simulation');
}

async function reconcileBasketballLifecycle() {
    const view = getBasketballViewState();
    const ledger = state.basketballLedger;

    // 旧pending兼容
    if (state.basketballStartPending) {
        state.basketballStartPending = false;
        await saveStateToMetadata();
    }

    if (!ledger?.active) {
        return;
    }

    const rawResult = String(view.match?.result || '').trim();

    // 只有出现明确终场赛果，才允许关闭扩展账本。
    // 单纯raw active=false完全忽略，因为MVU已经证明会误写这个字段。
    if (
        view.rawActive === false &&
        (rawResult === '胜' || rawResult === '负')
    ) {
        ledger.active = false;
        ledger.finalResult = rawResult;
        ledger.updatedAt = Date.now();
        state.basketballLedger = ledger;
        state.basketballEnding = false;
        state.basketballOutcomeTarget = null;

        registerNaturalTournamentFinishIfNeeded(view);

        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderBasketballControl(true);
    }
}


const BASKETBALL_CUMULATIVE_FIELDS = [
    'hibiya_score',
    'opponent_score',
    'player_points',
    'player_rebounds',
    'player_assists',
    'player_steals',
    'player_blocks',
    'player_turnovers',
    'player_fouls',
];

const BASKETBALL_DELTA_FIELDS = [
    'hibiya_score',
    'opponent_score',
    'player_points',
    'player_rebounds',
    'player_assists',
    'player_steals',
    'player_blocks',
    'player_turnovers',
    'player_fouls',
];

function basketballMatchKey(view = getBasketballViewState()) {
    const competition = String(view.competition || '无').trim();
    const round = String(view.round || '无').trim();
    const opponent = String(view.opponent || '无').trim();

    return `${competition}||${round}||${opponent}`;
}

function readCumulativeBasketballValues(match = {}) {
    const result = {};

    for (const field of BASKETBALL_CUMULATIVE_FIELDS) {
        result[field] = nonNegativeInt(match?.[field] ?? 0);
    }

    result.player_stamina = clampInt(match?.player_stamina ?? 98, 0, 100);
    return result;
}

function buildBasketballLedgerFromView(view = getBasketballViewState()) {
    return {
        matchKey: basketballMatchKey(view),
        active: !!view.active,
        values: readCumulativeBasketballValues(view.match),
        updatedAt: Date.now(),
    };
}

function ensureBasketballLedger(view = getBasketballViewState()) {
    const ledger = state.basketballLedger;

    if (!view.active) {
        return ledger;
    }

    // v2.6：比赛进行中绝不因为赛事/轮次/对手文本轻微变化而重建账本。
    // 新账本只能由“真正开始一场新比赛”生命周期显式创建。
    if (ledger?.active && ledger?.values) {
        ledger.matchKey = basketballMatchKey(view);
        ledger.competition = view.competition;
        ledger.round = view.round;
        ledger.opponent = view.opponent;
        state.basketballLedger = ledger;
        return ledger;
    }

    // 兼容升级时已经在比赛中的旧聊天：没有账本时仅收养一次当前MVU基线。
    state.basketballLedger = {
        ...buildBasketballLedgerFromView(view),
        ledgerId: `adopted-${Date.now()}`,
        competition: view.competition,
        round: view.round,
        opponent: view.opponent,
        adoptedExistingMatch: true,
    };

    return state.basketballLedger;
}

function getAuthoritativeBasketballValues(view = getBasketballViewState()) {
    if (view.active) {
        const ledger = ensureBasketballLedger(view);
        if (ledger?.values) {
            return {
                ...readCumulativeBasketballValues(view.match),
                ...cloneData(ledger.values),
            };
        }
    }

    return readCumulativeBasketballValues(view.match);
}

function buildBasketballLedgerAuthorityLines() {
    const view = getBasketballViewState();
    if (!state.basketballLedger?.active) return [];

    const ledger = state.basketballLedger;
    const v = ledger.values || {};
    const manualSnapshot = ledger.manualSnapshot;

    const period =
        manualSnapshot?.period ||
        String(view.match?.period || '当前节次');

    const clock =
        manualSnapshot?.clock ||
        normalizeBasketballClock(view.match?.clock || '', period) ||
        String(view.match?.clock || '当前时间');

    return [
        '',
        '【当前篮球权威状态｜本轮最高优先级】',
        `当前节次：${period}`,
        `当前剩余时间：${clock}`,
        `当前比分：日比谷 ${nonNegativeInt(v.hibiya_score)} : ${nonNegativeInt(v.opponent_score)} ${view.opponent || '对手'}`,
        `陈予哲累计：PTS=${nonNegativeInt(v.player_points)}；REB=${nonNegativeInt(v.player_rebounds)}；AST=${nonNegativeInt(v.player_assists)}；STL=${nonNegativeInt(v.player_steals)}；BLK=${nonNegativeInt(v.player_blocks)}；TOV=${nonNegativeInt(v.player_turnovers)}；PF=${nonNegativeInt(v.player_fouls)}；体能=${clampInt(v.player_stamina ?? 98,0,100)}/100`,
        '- 以上就是“现在这一刻”的客观比赛事实，优先级高于旧聊天、旧楼层、世界书里的泛化规则和模型自己的推算。',
        '- 下一段只能从这个时点向后继续；不得回到更早节次、比赛开场或历史回合。',
        '- 没有新事件的累计字段必须原样保持；有新事件时只报告本轮DELTA，由导演台加到上述基线上。',
        '- 正文无需频繁报分。若确实报出具体比分，必须等于当前权威比分或由当前权威比分加上本轮已发生有效得分后的正确新比分。',
        '- 不得引用旧聊天中任何已经失效的具体比分数字。',
    ];
}


function basketballLedgerEventSignature(text) {
    const raw = String(text || '');
    let hash = 2166136261;

    for (let i = 0; i < raw.length; i += 1) {
        hash ^= raw.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return `e${(hash >>> 0).toString(16)}`;
}

function parseBasketballDeltaComments(text) {
    const source = String(text || '');
    const patterns = [
        /<!--\s*HIBIYA_BBALL_DELTA\s*:\s*(\{[\s\S]*?\})\s*-->/gi,
        /<HIBIYA_BBALL_DELTA>\s*(\{[\s\S]*?\})\s*<\/HIBIYA_BBALL_DELTA>/gi,
        /\[HIBIYA_BBALL_DELTA\]\s*(\{[\s\S]*?\})\s*\[\/HIBIYA_BBALL_DELTA\]/gi,
    ];

    const items = [];
    const seenRaw = new Set();

    for (const regex of patterns) {
        let match;
        while ((match = regex.exec(source))) {
            const raw = match[0];
            if (seenRaw.has(raw)) continue;
            seenRaw.add(raw);

            try {
                const parsed = JSON.parse(match[1]);
                if (!parsed || typeof parsed !== 'object') continue;

                const delta = {};
                for (const field of BASKETBALL_DELTA_FIELDS) {
                    delta[field] = Math.max(0, Number(parsed[field] ?? 0) || 0);
                }

                if (parsed.player_stamina_delta !== undefined) {
                    delta.player_stamina_delta =
                        Math.max(-100, Math.min(100, Number(parsed.player_stamina_delta) || 0));
                }

                items.push({delta, raw});
            } catch (error) {
                console.warn(`[${EXT}] basketball delta parse failed`, error, match[1]);
            }
        }
    }

    return items;
}

function getLatestAssistantNarrativeMessage() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];

    for (let i = chat.length - 1; i >= 0; i -= 1) {
        const message = chat[i];
        if (!message || message.is_system || message.is_user) continue;

        const text = getChatMessageText(message);
        if (!text) continue;

        return {
            index: i,
            text,
        };
    }

    return null;
}

function getLatestUserNarrativeMessage() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];

    for (let i = chat.length - 1; i >= 0; i -= 1) {
        const message = chat[i];
        if (!message || message.is_system || !message.is_user) continue;
        const text = getChatMessageText(message);
        if (!text) continue;
        return { index: i, text };
    }
    return null;
}

async function writeBasketballLedgerToLatestMvu(ledger, source = 'ledger') {
    if (!ledger?.values) return false;

    const view = getBasketballViewState();
    if (!view.active) return false;

    ledger.matchKey = basketballMatchKey(view);
    ledger.competition = view.competition;
    ledger.round = view.round;
    ledger.opponent = view.opponent;

    const paths = {
        '当前比赛状态.active': true,
        '当前比赛状态.result': '进行中',
        '篮球赛事状态.status': '比赛中',
    };

    for (const field of BASKETBALL_CUMULATIVE_FIELDS) {
        paths[`当前比赛状态.${field}`] =
            nonNegativeInt(ledger.values[field] ?? 0);
    }

    paths['当前比赛状态.player_stamina'] =
        clampInt(ledger.values.player_stamina ?? 98, 0, 100);

    const current = readCumulativeBasketballValues(view.match);
    const differs =
        !view.rawActive ||
        String(view.match?.result || '') !== '进行中' ||
        String(view.tournament?.status || '') !== '比赛中' ||
        BASKETBALL_CUMULATIVE_FIELDS.some(field =>
            current[field] !== paths[`当前比赛状态.${field}`]
        ) ||
        current.player_stamina !== paths['当前比赛状态.player_stamina'];

    if (!differs) return false;

    const variables = getLatestMvuData();
    if (!variables?.stat_data) return false;

    const next = cloneData(variables);
    for (const [path, value] of Object.entries(paths)) {
        setPath(next.stat_data, path, value);
    }

    try {
        await replaceLatestMvuData(next);
        console.info(`[${EXT}] basketball ledger reconciled (${source})`, paths);
        renderBasketballControl(true);
        renderWorldStatus();
        return true;
    } catch (error) {
        console.error(`[${EXT}] basketball ledger write failed`, error);
        return false;
    }
}

async function reconcileBasketballLedgerMonotonic() {
    const view = getBasketballViewState();
    const ledger = state.basketballLedger;

    // 没有扩展侧活动账本时，不主动“猜”一场正在进行的比赛。
    if (!ledger?.active || !ledger?.values) {
        return false;
    }

    // v2.8：比赛累计数据实行“单写入者”。
    // active=true期间，MVU中的比分/个人统计只是一份镜像，
    // 绝不能反向合并进权威账本，否则会和DELTA重复计分。
    ledger.matchKey = basketballMatchKey(view);
    ledger.competition = ledger.competition || view.competition;
    ledger.round = ledger.round || view.round;
    ledger.opponent = ledger.opponent || view.opponent;
    ledger.updatedAt = Date.now();

    state.basketballLedger = ledger;
    await saveStateToMetadata();

    // 任何MVU清零/错写，统一由账本覆盖回去。
    await writeBasketballLedgerToLatestMvu(ledger, 'single-writer-mirror');
    return true;
}

async function processHiddenBasketballEventDelta() {
    const view = getBasketballViewState();
    if (!view.active) return false;

    const latestMessage = getLatestAssistantNarrativeMessage();
    if (!latestMessage) return false;

    const parsed = parseBasketballDeltaComments(latestMessage.text);
    if (!parsed.length) return false;

    const ledger = ensureBasketballLedger(view);
    if (!ledger) return false;

    let applied = false;

    for (const item of parsed) {
        const signature =
            basketballLedgerEventSignature(
                `${latestMessage.index}|${ledger.ledgerId || 'active-match'}|${item.raw}`
            );

        if (state.basketballProcessedEvents.includes(signature)) {
            continue;
        }

        for (const field of BASKETBALL_DELTA_FIELDS) {
            ledger.values[field] =
                nonNegativeInt(ledger.values[field] ?? 0) +
                nonNegativeInt(item.delta[field] ?? 0);
        }

        if (item.delta.player_stamina_delta !== undefined) {
            ledger.values.player_stamina = clampInt(
                Number(ledger.values.player_stamina ?? 98) +
                    Number(item.delta.player_stamina_delta || 0),
                0,
                100
            );
        }

        state.basketballProcessedEvents.push(signature);
        state.basketballProcessedEvents =
            state.basketballProcessedEvents.slice(-80);

        ledger.lastDelta = cloneData(item.delta);
        ledger.lastDeltaMessageIndex = latestMessage.index;
        ledger.lastDeltaAppliedAt = Date.now();

        // 手动快照只负责锁定“运行”的起点。
        // 一旦运行后真正发生了新的篮球事件，就释放快照，
        // 后续节次/时钟重新跟随自然比赛推进。
        if (ledger.manualSnapshot?.savedAt) {
            ledger.manualSnapshot = null;
        }

        applied = true;
    }

    if (!applied) return false;

    ledger.updatedAt = Date.now();
    state.basketballLedger = ledger;

    await saveStateToMetadata();
    await writeBasketballLedgerToLatestMvu(ledger, 'hidden-event-delta');

    return true;
}

async function reconcileAuthoritativeBasketballLedger() {
    const ledger = state.basketballLedger;

    if (!ledger?.active || !ledger?.values) {
        return;
    }

    // v2.8单写入者：
    // 1. 当前回复的隐藏DELTA是唯一自动增量来源；
    // 2. 从不再读取MVU累计值来“补高”账本；
    // 3. 最后把账本镜像回MVU。
    await processHiddenBasketballEventDelta();

    await writeBasketballLedgerToLatestMvu(
        state.basketballLedger,
        'single-writer-authority'
    );
}

function syncBasketballLedgerFromManualSave(snapshot = null) {
    const view = getBasketballViewState();
    if (!view.active) return false;

    const previousLedger = state.basketballLedger;
    const nextSnapshot = snapshot || readBasketballSnapshotEditor();

    if (!nextSnapshot.clock) {
        return false;
    }

    state.basketballLedger = {
        matchKey: basketballMatchKey(view),
        competition: view.competition,
        round: view.round,
        opponent: view.opponent,
        ledgerId: previousLedger?.ledgerId || `match-${Date.now()}`,
        active: true,
        adoptedExistingMatch: false,
        values: {
            hibiya_score: nonNegativeInt(nextSnapshot.hibiya_score),
            opponent_score: nonNegativeInt(nextSnapshot.opponent_score),
            player_points: nonNegativeInt(nextSnapshot.player_points),
            player_rebounds: nonNegativeInt(nextSnapshot.player_rebounds),
            player_assists: nonNegativeInt(nextSnapshot.player_assists),
            player_steals: nonNegativeInt(nextSnapshot.player_steals),
            player_blocks: nonNegativeInt(nextSnapshot.player_blocks),
            player_turnovers: nonNegativeInt(nextSnapshot.player_turnovers),
            player_fouls: nonNegativeInt(nextSnapshot.player_fouls),
            player_stamina: clampInt(nextSnapshot.player_stamina, 0, 100),
        },
        manualSnapshot: {
            period: nextSnapshot.period,
            clock: nextSnapshot.clock,
            hibiya_score: nonNegativeInt(nextSnapshot.hibiya_score),
            opponent_score: nonNegativeInt(nextSnapshot.opponent_score),
            player_points: nonNegativeInt(nextSnapshot.player_points),
            player_rebounds: nonNegativeInt(nextSnapshot.player_rebounds),
            player_assists: nonNegativeInt(nextSnapshot.player_assists),
            player_steals: nonNegativeInt(nextSnapshot.player_steals),
            player_blocks: nonNegativeInt(nextSnapshot.player_blocks),
            player_turnovers: nonNegativeInt(nextSnapshot.player_turnovers),
            player_fouls: nonNegativeInt(nextSnapshot.player_fouls),
            player_stamina: clampInt(nextSnapshot.player_stamina, 0, 100),
            savedAt: Date.now(),
        },
        updatedAt: Date.now(),
    };

    return true;
}

function getBasketballViewState() {
    const stat = getLatestStatData() || {};
    const match = stat?.当前比赛状态 || {};
    const tournament = stat?.篮球赛事状态 || {};

    const rawActive = !!match.active;

    // v2.8：只要扩展账本明确仍处于本场比赛中，
    // MVU偶发把active写回false也不能结束比赛。
    const ledgerActive = !!state.basketballLedger?.active;
    const active = ledgerActive || rawActive;

    const competition =
        active && (
            state.basketballLedger?.competition ||
            (match.competition && match.competition !== '无' ? match.competition : '')
        )
            ? (
                state.basketballLedger?.competition ||
                match.competition
            )
            : tournament.competition || '无';

    const round =
        active && (
            state.basketballLedger?.round ||
            (match.round && match.round !== '无' ? match.round : '')
        )
            ? (
                state.basketballLedger?.round ||
                match.round
            )
            : tournament.round || '无';

    const opponent =
        active && (
            state.basketballLedger?.opponent ||
            (match.opponent && match.opponent !== '无' ? match.opponent : '')
        )
            ? (
                state.basketballLedger?.opponent ||
                match.opponent
            )
            : tournament.opponent || '无';

    return {
        stat,
        match,
        tournament,
        rawActive,
        ledgerActive,
        active,
        competition,
        round,
        opponent,
    };
}

function basketballOutcomeTargetText() {
    const target = state.basketballOutcomeTarget;
    if (!target) return '无赛果导演目标';

    const resultText = target.result === '胜' ? '最终获胜' : '最终失利';
    return `${resultText} · ${target.competition || '当前比赛'} · ${target.round || '当前轮次'} · vs ${target.opponent || '当前对手'}`;
}

function renderBasketballControl(force = false) {
    const root = document.getElementById('hibiya-basketball-page');
    if (!root) return;

    const view = getBasketballViewState();
    const {match, tournament, active, competition, round, opponent} = view;

    renderTournamentHistory();
    const locks = getBasketballLockState(view);

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? '—';
    };

    setText('hibiya-bball-competition', competition || '无');
    setText('hibiya-bball-round', round || '无');
    setText('hibiya-bball-opponent', opponent || '无');
    setText('hibiya-bball-kind', match.match_type || (active ? '比赛' : '待赛'));
    setText(
        'hibiya-bball-status',
        state.basketballEnding
            ? '正在模拟至终场'
            : state.basketballStartPending
                ? '旧版开赛状态恢复中'
                : active
                    ? '比赛进行中'
                    : (tournament.status || '待赛')
    );
    setText(
        'hibiya-bball-lock',
        tournament.opponent_locked ? '对手已锁定' : '对手未锁定'
    );
    setText('hibiya-bball-outcome-target', basketballOutcomeTargetText());

    setText('hibiya-tournament-view-competition', tournament.competition || competition || '无');
    setText('hibiya-tournament-view-round', tournament.round || round || '无');
    setText('hibiya-tournament-view-opponent', tournament.opponent || opponent || '无');
    setText('hibiya-tournament-view-status', tournament.status || '无');
    setText('hibiya-tournament-view-lock', tournament.opponent_locked ? '已锁定' : '未锁定');
    setText(
        'hibiya-tournament-view-datetime',
        [tournament.next_match_date, tournament.next_match_time].filter(Boolean).join(' · ') || '未确定'
    );

    const tournamentBadge = document.getElementById('hibiya-tournament-lock-badge');
    if (tournamentBadge) {
        tournamentBadge.textContent =
            tournament.opponent_locked ? '对手已锁定 · 自动维护' : '自动维护';
    }

    const autoOpponentButton =
        document.getElementById('hibiya-bball-auto-opponent');

    if (autoOpponentButton) {
        autoOpponentButton.textContent =
            String(tournament.status || '') === '晋级'
                ? '自动确定并锁定下一轮对手'
                : '自动确定并锁定对手';

        const currentCompetition =
            String(tournament.competition || competition || '').trim();

        setControlDisabled(
            autoOpponentButton,
            active ||
            isCompetitionActuallyBlocked(currentCompetition, tournament)
        );
    }

    const runTournamentInfoButton =
        document.getElementById('hibiya-bball-run-tournament-info');

    if (runTournamentInfoButton) {
        const currentCompetition =
            String(tournament.competition || competition || '').trim();

        const canRunTournamentInfo =
            !active &&
            !!tournament.opponent_locked &&
            !!tournament.opponent &&
            tournament.opponent !== '无' &&
            !isCompetitionActuallyBlocked(currentCompetition, tournament);

        setControlDisabled(
            runTournamentInfoButton,
            !canRunTournamentInfo
        );
    }

    const authoritative = getAuthoritativeBasketballValues(view);
    const scoreHome = nonNegativeInt(authoritative.hibiya_score ?? 0);
    const scoreAway = nonNegativeInt(authoritative.opponent_score ?? 0);
    setText('hibiya-bball-score-display', `${scoreHome} : ${scoreAway}`);

    // 共享冷却：两个比赛内栏目完全由同一状态控制。
    document
        .querySelectorAll('#hibiya-basketball-page [data-match-control]')
        .forEach(el => setControlDisabled(el, !locks.matchControlsEnabled));

    // 开始/结束是独立状态机按钮。
    setControlDisabled(
        document.getElementById('hibiya-bball-start-match'),
        !locks.startEnabled
    );
    const postgameReady =
        postgamePreviewValidation(view).ready;

    // v3.5：保存赛后数据后才允许真正提交赛果。
    setControlDisabled(
        document.getElementById('hibiya-bball-end-match'),
        !locks.endEnabled || !postgameReady
    );

    const hasOpponent = opponent && opponent !== '无';

    setControlDisabled(
        document.getElementById('hibiya-bball-win'),
        !(locks.matchControlsEnabled && hasOpponent && postgameReady)
    );
    setControlDisabled(
        document.getElementById('hibiya-bball-lose'),
        !(locks.matchControlsEnabled && hasOpponent && postgameReady)
    );

    const postgameMode =
        document.getElementById('hibiya-postgame-stats-mode');
    if (postgameMode) {
        setControlDisabled(
            postgameMode,
            !locks.matchControlsEnabled
        );
    }

    const samePreview =
        samePostgamePreviewMatch(
            state.basketballPostgamePreview,
            view
        );

    document
        .querySelectorAll('#hibiya-postgame-custom-wrap input')
        .forEach(el =>
            setControlDisabled(
                el,
                !locks.matchControlsEnabled ||
                (
                    state.basketballPostgameStatsMode === '自动生成' &&
                    !samePreview
                )
            )
        );

    setControlDisabled(
        document.getElementById('hibiya-postgame-generate'),
        !locks.matchControlsEnabled
    );
    setControlDisabled(
        document.getElementById('hibiya-postgame-reset'),
        !locks.matchControlsEnabled
    );
    setControlDisabled(
        document.getElementById('hibiya-postgame-save'),
        !locks.matchControlsEnabled
    );

    syncPostgameStatsEditor(false);

    const cooledPanels = document.querySelectorAll(
        '#hibiya-basketball-page [data-match-panel]'
    );
    cooledPanels.forEach(panel => {
        panel.classList.toggle('is-cooled-panel', !locks.matchControlsEnabled);
    });

    if ((basketballDataDirty || basketballTournamentDirty || basketballPlayDirty) && !force) {
        return;
    }

    const fill = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value ?? '';
    };

    // 完整比赛快照：节次 / 时间 / 比分 / 个人数据
    const savedSnapshot = state.basketballLedger?.manualSnapshot;
    const snapshotPeriod =
        savedSnapshot?.period ||
        String(match.period || '第一节');

    const snapshotClock =
        savedSnapshot?.clock ||
        normalizeBasketballClock(match.clock || '10:00', snapshotPeriod) ||
        (String(snapshotPeriod).includes('加时') ? '05:00' : '10:00');

    fill('hibiya-edit-match-period', snapshotPeriod);
    fill('hibiya-edit-match-clock', snapshotClock);

    fill('hibiya-edit-hibiya-score', scoreHome);
    fill('hibiya-edit-opponent-score', scoreAway);
    fill('hibiya-edit-player-points', nonNegativeInt(authoritative.player_points ?? 0));
    fill('hibiya-edit-player-rebounds', nonNegativeInt(authoritative.player_rebounds ?? 0));
    fill('hibiya-edit-player-assists', nonNegativeInt(authoritative.player_assists ?? 0));
    fill('hibiya-edit-player-steals', nonNegativeInt(authoritative.player_steals ?? 0));
    fill('hibiya-edit-player-blocks', nonNegativeInt(authoritative.player_blocks ?? 0));
    fill('hibiya-edit-player-turnovers', nonNegativeInt(authoritative.player_turnovers ?? 0));
    fill('hibiya-edit-player-fouls', nonNegativeInt(authoritative.player_fouls ?? 0));
    fill('hibiya-edit-player-stamina', clampInt(authoritative.player_stamina ?? 98, 0, 100));

    // 赛事编辑只有展开时才同步输入框。
    if (isTournamentEditorOpen() && !basketballTournamentDirty) {
        fillTournamentEditorFromCurrent();
    }

    // 比赛编辑：始终显示最后保存配置。
    writeBasketballPlayEditor(
        state.basketballPlayPreset?.savedAt
            ? state.basketballPlayPreset
            : DEFAULT_STATE.basketballPlayPreset
    );

    basketballDataDirty = false;
    basketballTournamentDirty = false;
    basketballPlayDirty = false;
}

async function saveBasketballNumbers() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('比赛未开始或正在收束，当前比赛快照处于冷却状态。', 'warning');
        return false;
    }

    const snapshot = readBasketballSnapshotEditor();

    if (!snapshot.clock) {
        const max = snapshot.period.includes('加时') ? '05:00' : '10:00';
        notify(
            `比赛时间格式无效。请输入 MM:SS，${snapshot.period}可用范围为 00:00～${max}。`,
            'warning'
        );
        return false;
    }

    const paths = {
        '当前比赛状态.period': snapshot.period,
        '当前比赛状态.clock': snapshot.clock,
        '当前比赛状态.hibiya_score': snapshot.hibiya_score,
        '当前比赛状态.opponent_score': snapshot.opponent_score,
        '当前比赛状态.player_points': snapshot.player_points,
        '当前比赛状态.player_rebounds': snapshot.player_rebounds,
        '当前比赛状态.player_assists': snapshot.player_assists,
        '当前比赛状态.player_steals': snapshot.player_steals,
        '当前比赛状态.player_blocks': snapshot.player_blocks,
        '当前比赛状态.player_turnovers': snapshot.player_turnovers,
        '当前比赛状态.player_fouls': snapshot.player_fouls,
        '当前比赛状态.player_stamina': snapshot.player_stamina,
        '当前比赛状态.match_notes':
            `作者手动确认比赛快照：${snapshot.period} ${snapshot.clock}，` +
            `日比谷${snapshot.hibiya_score}:${snapshot.opponent_score}对手；` +
            `陈予哲${snapshot.player_points}分${snapshot.player_rebounds}板` +
            `${snapshot.player_assists}助${snapshot.player_steals}断${snapshot.player_blocks}帽。`,
    };

    const ledgerOk = syncBasketballLedgerFromManualSave(snapshot);
    if (!ledgerOk) {
        notify('保存比赛快照失败。', 'error');
        return false;
    }

    await saveStateToMetadata();

    const ok = await updateMvu(paths);
    if (!ok) return false;

    basketballDataDirty = false;
    basketballDataHasSavedSnapshot = true;

    renderBasketballControl(true);
    renderImportantSchedule();

    notify(
        `比赛快照已保存：${snapshot.period} ${snapshot.clock} · ` +
        `${snapshot.hibiya_score}:${snapshot.opponent_score}。点击“运行”将只从这一刻之后继续。`,
        'success'
    );

    return true;
}



// ============================================================
// v2.7 赛事快捷选择 / 动态对手池
// ============================================================

const TOURNAMENT_SELECT_OPTIONS = [
    '自动',
    '关东大会东京预选',
    '关东大会',
    'Inter-High东京预选',
    '全国Inter-High',
    '新人战支部预选',
    'Winter Cup东京第二次预选',
    'Winter Cup全国赛',
    '新人战本大会',
    '关东新人大会',
    '自定义',
];

const ROUND_SELECT_OPTIONS = [
    '自动',
    '第一轮',
    '第二轮',
    '第三轮',
    '第四轮',
    '第五轮',
    '第六轮',
    '16强',
    '八强赛',
    '四强赛',
    '半决赛',
    '决赛',
    '自定义',
];

const TOKYO_OPPONENT_POOL = [
    '八王子学園八王子高等学校',
    '國學院大學久我山高等学校',
    '帝京高等学校',
    '実践学園高等学校',
    '成立学園高等学校',
    '早稲田実業学校高等部',
    '豊島学院高等学校',
    '日本大学第三高等学校',
    '専修大学附属高等学校',
    '日本大学豊山高等学校',
];

const KANTO_OPPONENT_POOL = [
    '山梨学院高等学校',
    '日本航空高等学校',
    '正智深谷高等学校',
    '柏市立柏高等学校',
    'つくば秀英高等学校',
    '横浜清風高等学校',
    '星槎国際高等学校湘南',
    '東海大学付属相模高等学校',
    '土浦日本大学高等学校',
    '埼玉栄高等学校',
];

const NATIONAL_OPPONENT_POOL = [
    '福岡大学附属大濠高等学校',
    '福岡第一高等学校',
    '東山高等学校',
    '鳥取城北高等学校',
    '開志国際高等学校',
    '北陸高等学校',
    '仙台大学附属明成高等学校',
    '中部大学第一高等学校',
    '帝京長岡高等学校',
    '藤枝明誠高等学校',
];

const TOURNAMENT_AUTO_DATES = {
    '关东大会东京预选': [
        '2026-04-12','2026-04-19','2026-04-26','2026-04-29',
        '2026-05-03','2026-05-04','2026-05-05',
    ],
    '关东大会': [
        '2026-06-06','2026-06-07',
    ],
    'Inter-High东京预选': [
        '2026-05-24','2026-05-31','2026-06-07','2026-06-14',
        '2026-06-20','2026-06-21','2026-06-26','2026-06-27','2026-06-28',
    ],
    '全国Inter-High': [
        '2026-07-28','2026-07-29','2026-07-30','2026-07-31','2026-08-01','2026-08-02',
    ],
    '新人战支部预选': [
        '2026-10-18','2026-11-15',
    ],
    'Winter Cup东京第二次预选': [
        '2026-10-25','2026-11-08',
    ],
    'Winter Cup全国赛': [
        '2026-12-23','2026-12-24','2026-12-25','2026-12-26',
        '2026-12-27','2026-12-28','2026-12-29',
    ],
    '新人战本大会': [
        '2027-01-09','2027-01-24',
    ],
    '关东新人大会': [
        '2027-02-06','2027-02-07',
    ],
};


// v3.2 项目内部自动赛历。
// 日期遵循本项目已确定赛事窗口；具体开赛时刻用于RP世界时间推进，
// 不宣称是现实官方某场比赛的精确开球时间。
const TOURNAMENT_ROUND_SCHEDULES = {
    '关东大会东京预选': {
        '第一轮': ['2026-04-12','12:00'],
        '第二轮': ['2026-04-19','12:00'],
        '第三轮': ['2026-04-26','12:00'],
        '第四轮': ['2026-04-29','13:30'],
        '16强': ['2026-04-29','13:30'],
        '八强赛': ['2026-05-03','13:30'],
        '四强赛': ['2026-05-04','13:30'],
        '半决赛': ['2026-05-04','13:30'],
        '决赛': ['2026-05-05','15:00'],
    },
    '关东大会': {
        '第一轮': ['2026-06-06','12:00'],
        '第二轮': ['2026-06-06','15:00'],
        '八强赛': ['2026-06-06','15:00'],
        '四强赛': ['2026-06-07','10:30'],
        '半决赛': ['2026-06-07','10:30'],
        '决赛': ['2026-06-07','15:00'],
    },
    'Inter-High东京预选': {
        '第一轮': ['2026-05-24','12:00'],
        '第二轮': ['2026-05-31','12:00'],
        '第三轮': ['2026-06-07','12:00'],
        '第四轮': ['2026-06-14','12:00'],
        '16强': ['2026-06-20','13:30'],
        '八强赛': ['2026-06-21','13:30'],
        '四强赛': ['2026-06-26','13:30'],
        '半决赛': ['2026-06-27','13:30'],
        '决赛': ['2026-06-28','15:00'],
    },
    '全国Inter-High': {
        '第一轮': ['2026-07-28','12:00'],
        '第二轮': ['2026-07-29','12:00'],
        '第三轮': ['2026-07-30','12:00'],
        '16强': ['2026-07-30','15:00'],
        '八强赛': ['2026-07-31','13:30'],
        '半决赛': ['2026-08-01','13:30'],
        '决赛': ['2026-08-02','15:00'],
    },
    '新人战支部预选': {
        '第一轮': ['2026-10-18','12:00'],
        '第二轮': ['2026-10-25','12:00'],
        '第三轮': ['2026-11-01','12:00'],
        '四强赛': ['2026-11-08','13:30'],
        '半决赛': ['2026-11-08','13:30'],
        '决赛': ['2026-11-15','15:00'],
    },
    'Winter Cup东京第二次预选': {
        '第一轮': ['2026-10-25','12:00'],
        '第二轮': ['2026-11-01','12:00'],
        '四强赛': ['2026-11-07','13:30'],
        '半决赛': ['2026-11-07','13:30'],
        '决赛': ['2026-11-08','15:00'],
    },
    'Winter Cup全国赛': {
        '第一轮': ['2026-12-23','12:00'],
        '第二轮': ['2026-12-24','12:00'],
        '第三轮': ['2026-12-25','12:00'],
        '16强': ['2026-12-26','13:30'],
        '八强赛': ['2026-12-27','13:30'],
        '半决赛': ['2026-12-28','13:30'],
        '决赛': ['2026-12-29','15:00'],
    },
    '新人战本大会': {
        '第一轮': ['2027-01-09','12:00'],
        '第二轮': ['2027-01-10','12:00'],
        '16强': ['2027-01-16','12:00'],
        '八强赛': ['2027-01-17','13:30'],
        '半决赛': ['2027-01-23','13:30'],
        '决赛': ['2027-01-24','15:00'],
    },
    '关东新人大会': {
        '第一轮': ['2027-02-06','12:00'],
        '第二轮': ['2027-02-06','15:00'],
        '四强赛': ['2027-02-07','10:30'],
        '半决赛': ['2027-02-07','10:30'],
        '决赛': ['2027-02-07','15:00'],
    },
};

const AUTO_MATCH_TIME_SLOTS = [
    '09:00',
    '10:30',
    '12:00',
    '13:30',
    '15:00',
    '16:30',
];


function isCompetitionEliminated(competition, tournament = getBasketballViewState().tournament) {
    const name = String(competition || '').trim();
    if (!name || name === '无') return false;
    return nameSetContainsLoose(
        parseNameSet(tournament?.eliminated_competitions),
        name
    );
}

function isCompetitionActuallyBlocked(competition, tournament = getBasketballViewState().tournament) {
    const name = String(competition || '').trim();
    if (!name || name === '无') return false;

    if (isCompetitionEliminated(name, tournament)) return true;

    return (
        tournamentMatches(tournament?.competition, name) &&
        String(tournament?.status || '') === '赛事结束'
    );
}

function firstRoundForCompetition() {
    return '第一轮';
}

function automaticScheduleForTournament(competition, round, view = getBasketballViewState()) {
    const comp = String(competition || '').trim();
    const r = String(round || '').trim() || '第一轮';

    const direct = TOURNAMENT_ROUND_SCHEDULES?.[comp]?.[r];
    if (direct) {
        return {date: direct[0], time: direct[1], source: 'round-map'};
    }

    const dates = TOURNAMENT_AUTO_DATES[comp] || [];
    const worldDate = String(view.stat?.世界状态?.date || '').trim();

    const date =
        dates.find(item => !worldDate || item >= worldDate) ||
        dates[dates.length - 1] ||
        String(view.tournament?.next_match_date || '').trim();

    return {
        date,
        time: automaticMatchTime(comp, r, '', date),
        source: dates.length ? 'tournament-window' : 'fallback',
    };
}

function resolveAutomaticRoundForCompetition(competition, currentCompetition = '') {
    const nextCompetition = String(competition || '').trim();
    const existingCompetition = String(currentCompetition || '').trim();
    const view = getBasketballViewState();

    if (
        nextCompetition &&
        existingCompetition &&
        tournamentMatches(nextCompetition, existingCompetition)
    ) {
        const currentRound =
            String(view.tournament?.round || view.round || '').trim();

        if (currentRound && currentRound !== '无') return currentRound;
    }

    return firstRoundForCompetition(nextCompetition);
}

function resetTournamentEditorForCompetitionSwitch() {
    const competition = tournamentEditorSelectedCompetition();

    const roundSelect = document.getElementById('hibiya-edit-round-select');
    const opponentSelect = document.getElementById('hibiya-edit-opponent-select');
    const opponentCustom = document.getElementById('hibiya-edit-opponent-custom');
    const dateMode = document.getElementById('hibiya-edit-date-mode');
    const timeMode = document.getElementById('hibiya-edit-time-mode');
    const statusSelect = document.getElementById('hibiya-edit-tournament-status');
    const dateInput = document.getElementById('hibiya-edit-next-match-date');
    const timeInput = document.getElementById('hibiya-edit-next-match-time');

    if (roundSelect) roundSelect.value = '自动';
    if (dateMode) dateMode.value = '自动';
    if (timeMode) timeMode.value = '自动';
    if (statusSelect) statusSelect.value = '自动';
    if (dateInput) dateInput.value = '';
    if (timeInput) timeInput.value = '';

    renderOpponentSelectForTournament();

    if (opponentSelect) opponentSelect.value = '自动';
    if (opponentCustom) opponentCustom.value = '';

    syncTournamentEditorConditionalUi();

    notify(
        `已切换到“${competition}”：上一赛事的淘汰状态、旧轮次、旧对手和旧赛程不会继承。`,
        'info'
    );
}

function tournamentPoolKind(competition) {
    const text = String(competition || '');

    if (
        text.includes('东京预选') ||
        text.includes('东京第二次预选') ||
        text.includes('新人战支部预选') ||
        text.includes('新人战本大会')
    ) {
        return '东京';
    }

    if (
        text === '关东大会' ||
        text.includes('关东新人')
    ) {
        return '关东';
    }

    if (
        text.includes('全国Inter-High') ||
        text.includes('Winter Cup全国赛')
    ) {
        return '全国';
    }

    return '东京';
}

function getOpponentPoolForTournament(competition) {
    const kind = tournamentPoolKind(competition);

    if (kind === '关东') return [...KANTO_OPPONENT_POOL];
    if (kind === '全国') return [...NATIONAL_OPPONENT_POOL];
    return [...TOKYO_OPPONENT_POOL];
}

function fillSelectOptions(select, values, selectedValue) {
    if (!select) return;

    select.innerHTML = values
        .map(value => `<option value="${esc(value)}">${esc(value)}</option>`)
        .join('');

    if (selectedValue && values.includes(selectedValue)) {
        select.value = selectedValue;
    }
}

function setConditionalFieldVisible(id, visible) {
    const el = document.getElementById(id);
    if (el) el.hidden = !visible;
}

function tournamentEditorSelectedCompetition() {
    const mode = String(
        document.getElementById('hibiya-edit-competition-select')?.value || '自动'
    );

    if (mode === '自定义') {
        return String(
            document.getElementById('hibiya-edit-competition-custom')?.value || ''
        ).trim();
    }

    if (mode === '自动') {
        return resolveAutomaticCompetition();
    }

    return mode;
}

function resolveAutomaticCompetition() {
    const view = getBasketballViewState();

    if (view.competition && view.competition !== '无') {
        return view.competition;
    }

    const stat = getLatestStatData() || {};
    const events = getVisibleImportantEvents(stat, 12)
        .filter(event => event.type === 'basketball' && event.tournament);

    return events[0]?.tournament || '关东大会东京预选';
}

function resolveAutomaticRound() {
    const view = getBasketballViewState();

    if (view.round && view.round !== '无') {
        return view.round;
    }

    return '第一轮';
}


const CHINESE_ROUND_DIGITS = ['一','二','三','四','五','六','七','八','九','十'];

function nextTournamentRoundLabel(round) {
    const current = String(round || '').trim();

    const special = {
        '16强': '八强赛',
        '八强赛': '半决赛',
        '四强赛': '决赛',
        '半决赛': '决赛',
        '决赛': null,
    };

    if (Object.prototype.hasOwnProperty.call(special, current)) {
        return special[current];
    }

    const match = current.match(/^第([一二三四五六七八九十]+)轮$/);
    if (match) {
        const index = CHINESE_ROUND_DIGITS.indexOf(match[1]);
        if (index >= 0 && index < CHINESE_ROUND_DIGITS.length - 1) {
            return `第${CHINESE_ROUND_DIGITS[index + 1]}轮`;
        }
    }

    if (!current || current === '无') return '第一轮';

    // 自定义赛事无法可靠推断命名时，至少明确进入“下一轮”，
    // 绝不回退到第一轮。
    return '下一轮';
}

function nextScheduledTournamentDateForAdvance(competition, view = getBasketballViewState()) {
    const dates = TOURNAMENT_AUTO_DATES[competition] || [];
    if (!dates.length) {
        return String(view.tournament?.next_match_date || '').trim();
    }

    const worldDate = String(view.stat?.世界状态?.date || '').trim();
    const alreadyScheduled = String(view.tournament?.next_match_date || '').trim();

    // 如果系统已经提前维护出一个未来比赛日，优先保留，不要多跳一轮。
    if (
        alreadyScheduled &&
        (!worldDate || alreadyScheduled > worldDate)
    ) {
        return alreadyScheduled;
    }

    if (!worldDate) {
        const currentDate = String(view.tournament?.next_match_date || '').trim();
        if (currentDate) {
            return dates.find(date => date > currentDate) || '';
        }
        return dates[0] || '';
    }

    return dates.find(date => date > worldDate) || '';
}

function buildPostWinTournamentAdvance(view = getBasketballViewState()) {
    const competition = String(view.competition || view.tournament?.competition || '').trim();
    const completedRound =
        String(view.match?.round || view.round || view.tournament?.round || '').trim();

    const nextRound = nextTournamentRoundLabel(completedRound);

    if (!nextRound) {
        return {
            finished: true,
            competition,
            completedRound,
            nextRound: completedRound || '决赛',
            nextDate: '',
        };
    }

    const nextSchedule =
        automaticScheduleForTournament(competition, nextRound, view);

    return {
        finished: false,
        competition,
        completedRound,
        nextRound,
        nextDate: nextSchedule.date,
        nextTime: nextSchedule.time,
    };
}

function tournamentNeedsLegacyRoundAdvance(view = getBasketballViewState()) {
    const status = String(view.tournament?.status || '').trim();
    const lastResult = String(view.tournament?.last_result || view.match?.result || '').trim();
    const tournamentRound = String(view.tournament?.round || '').trim();
    const completedRound = String(view.match?.round || '').trim();

    return (
        !view.active &&
        lastResult === '胜' &&
        status === '晋级' &&
        completedRound &&
        tournamentRound === completedRound
    );
}

function nextAutomaticTournamentDate(competition) {
    const stat = getLatestStatData() || {};
    const today = String(stat?.世界状态?.date || '');
    const dates = TOURNAMENT_AUTO_DATES[competition] || [];

    if (!dates.length) {
        const current = String(stat?.篮球赛事状态?.next_match_date || '').trim();
        return current;
    }

    if (!today) return dates[0];

    return dates.find(date => date >= today) || dates[dates.length - 1];
}

function stableStringHash(text) {
    let hash = 0;

    for (const ch of String(text || '')) {
        hash = ((hash << 5) - hash + ch.charCodeAt(0)) | 0;
    }

    return Math.abs(hash);
}

function automaticMatchTime(competition, round, opponent, date) {
    const seed = stableStringHash(
        `${competition}|${round}|${opponent}|${date}`
    );

    return AUTO_MATCH_TIME_SLOTS[seed % AUTO_MATCH_TIME_SLOTS.length];
}

function randomOpponentFromPool(competition, exclude = '') {
    let pool = getOpponentPoolForTournament(competition);

    if (exclude && pool.length > 1) {
        pool = pool.filter(name => name !== exclude);
    }

    if (!pool.length) return '无';

    const index = Math.floor(randomUnit() * pool.length);
    return pool[Math.max(0, Math.min(pool.length - 1, index))];
}

function renderOpponentSelectForTournament(selectedOpponent = '') {
    const select = document.getElementById('hibiya-edit-opponent-select');
    const competition = tournamentEditorSelectedCompetition();
    const pool = getOpponentPoolForTournament(competition);

    const values = [
        '自动',
        ...pool,
        '自定义',
    ];

    let selected = selectedOpponent;

    if (!values.includes(selected)) {
        selected = selectedOpponent && selectedOpponent !== '无'
            ? '自定义'
            : '自动';
    }

    fillSelectOptions(select, values, selected);

    const label = document.getElementById('hibiya-opponent-pool-label');
    if (label) {
        label.textContent =
            `${tournamentPoolKind(competition)}赛事候选池 · 10所真实高校`;
    }

    const custom = document.getElementById('hibiya-edit-opponent-custom');
    if (custom && selected === '自定义' && selectedOpponent && selectedOpponent !== '无') {
        custom.value = selectedOpponent;
    }

    setConditionalFieldVisible(
        'hibiya-edit-opponent-custom-wrap',
        selected === '自定义'
    );
}

function syncTournamentEditorConditionalUi() {
    const competitionMode = String(
        document.getElementById('hibiya-edit-competition-select')?.value || '自动'
    );
    const roundMode = String(
        document.getElementById('hibiya-edit-round-select')?.value || '自动'
    );
    const opponentMode = String(
        document.getElementById('hibiya-edit-opponent-select')?.value || '自动'
    );
    const dateMode = String(
        document.getElementById('hibiya-edit-date-mode')?.value || '自动'
    );
    const timeMode = String(
        document.getElementById('hibiya-edit-time-mode')?.value || '自动'
    );

    setConditionalFieldVisible(
        'hibiya-edit-competition-custom-wrap',
        competitionMode === '自定义'
    );
    setConditionalFieldVisible(
        'hibiya-edit-round-custom-wrap',
        roundMode === '自定义'
    );
    setConditionalFieldVisible(
        'hibiya-edit-opponent-custom-wrap',
        opponentMode === '自定义'
    );
    setConditionalFieldVisible(
        'hibiya-edit-next-match-date-wrap',
        dateMode === '自定义'
    );
    setConditionalFieldVisible(
        'hibiya-edit-next-match-time-wrap',
        timeMode === '自定义'
    );

    const autoDatePreview = document.getElementById('hibiya-auto-date-preview');
    const autoTimePreview = document.getElementById('hibiya-auto-time-preview');

    const competition = tournamentEditorSelectedCompetition();
    const round =
        roundMode === '自定义'
            ? String(document.getElementById('hibiya-edit-round-custom')?.value || '').trim()
            : roundMode === '自动'
                ? resolveAutomaticRound()
                : roundMode;

    let opponent;

    if (opponentMode === '自定义') {
        opponent =
            String(document.getElementById('hibiya-edit-opponent-custom')?.value || '').trim();
    } else if (opponentMode === '自动') {
        opponent = '保存时随机分配';
    } else {
        opponent = opponentMode;
    }

    const schedule =
        automaticScheduleForTournament(
            competition,
            round,
            getBasketballViewState()
        );

    if (autoDatePreview) {
        autoDatePreview.textContent =
            dateMode === '自动'
                ? `自动：${schedule.date || '由系统确定'}`
                : '自定义日期';
    }

    if (autoTimePreview) {
        autoTimePreview.textContent =
            timeMode === '自动'
                ? `自动：${schedule.time || '由系统确定'}（按项目赛历）`
                : '自定义时间';
    }
}

function isTournamentEditorOpen() {
    const editor = document.getElementById('hibiya-tournament-editor');
    return !!editor && !editor.hidden;
}

function fillTournamentEditorFromCurrent() {
    const view = getBasketballViewState();
    const tournament = view.tournament || {};

    const competition = tournament.competition || view.competition || '无';
    const round = tournament.round || view.round || '无';
    const opponent = tournament.opponent || view.opponent || '无';

    const competitionSelect =
        document.getElementById('hibiya-edit-competition-select');
    fillSelectOptions(
        competitionSelect,
        TOURNAMENT_SELECT_OPTIONS,
        TOURNAMENT_SELECT_OPTIONS.includes(competition)
            ? competition
            : competition === '无'
                ? '自动'
                : '自定义'
    );

    const competitionCustom =
        document.getElementById('hibiya-edit-competition-custom');
    if (
        competitionCustom &&
        competition &&
        competition !== '无' &&
        !TOURNAMENT_SELECT_OPTIONS.includes(competition)
    ) {
        competitionCustom.value = competition;
    }

    const roundSelect =
        document.getElementById('hibiya-edit-round-select');
    fillSelectOptions(
        roundSelect,
        ROUND_SELECT_OPTIONS,
        ROUND_SELECT_OPTIONS.includes(round)
            ? round
            : round === '无'
                ? '自动'
                : '自定义'
    );

    const roundCustom =
        document.getElementById('hibiya-edit-round-custom');
    if (
        roundCustom &&
        round &&
        round !== '无' &&
        !ROUND_SELECT_OPTIONS.includes(round)
    ) {
        roundCustom.value = round;
    }

    renderOpponentSelectForTournament(opponent);

    const dateMode = document.getElementById('hibiya-edit-date-mode');
    const timeMode = document.getElementById('hibiya-edit-time-mode');

    if (dateMode) {
        dateMode.value =
            state.tournamentSchedulePreference?.dateMode === '自定义'
                ? '自定义'
                : '自动';
    }

    if (timeMode) {
        timeMode.value =
            state.tournamentSchedulePreference?.timeMode === '自定义'
                ? '自定义'
                : '自动';
    }

    const dateInput = document.getElementById('hibiya-edit-next-match-date');
    const timeInput = document.getElementById('hibiya-edit-next-match-time');

    if (dateInput) dateInput.value = tournament.next_match_date || '';
    if (timeInput) timeInput.value = tournament.next_match_time || '';

    const statusSelect =
        document.getElementById('hibiya-edit-tournament-status');
    if (statusSelect) {
        statusSelect.value =
            tournament.status && tournament.status !== '无'
                ? tournament.status
                : '自动';
    }

    tournamentEditorOriginalCompetition = String(competition || '').trim();
    syncTournamentEditorConditionalUi();
    basketballTournamentDirty = false;
}

function setTournamentEditorOpen(open) {
    const editor = document.getElementById('hibiya-tournament-editor');
    const readOnly = document.getElementById('hibiya-tournament-readonly');
    const readOnlyActions = document.getElementById('hibiya-tournament-readonly-actions');

    if (!editor) return;

    editor.hidden = !open;

    if (readOnly) {
        readOnly.classList.toggle('is-editing', !!open);
    }

    if (readOnlyActions) {
        readOnlyActions.hidden = !!open;
    }

    if (open) {
        fillTournamentEditorFromCurrent();
    } else {
        basketballTournamentDirty = false;
    }
}

function cancelTournamentEditor() {
    fillTournamentEditorFromCurrent();
    setTournamentEditorOpen(false);
    notify('未保存的赛事修改已取消。', 'info');
}

async function saveTournamentEditor() {
    const view = getBasketballViewState();
    const oldCompetition =
        String(view.tournament?.competition || '').trim();

    const competitionMode = String(
        document.getElementById('hibiya-edit-competition-select')?.value || '自动'
    );

    const competition =
        competitionMode === '自定义'
            ? String(document.getElementById('hibiya-edit-competition-custom')?.value || '').trim()
            : competitionMode === '自动'
                ? resolveAutomaticCompetition()
                : competitionMode;

    if (!competition || competition === '无') {
        notify('赛事无法确定，请选择具体赛事或填写自定义赛事。', 'warning');
        return false;
    }

    const competitionChanged =
        !!oldCompetition &&
        oldCompetition !== '无' &&
        !tournamentMatches(oldCompetition, competition);

    const eliminatedHere =
        isCompetitionEliminated(competition, view.tournament);

    const roundMode = String(
        document.getElementById('hibiya-edit-round-select')?.value || '自动'
    );

    const round =
        roundMode === '自定义'
            ? String(document.getElementById('hibiya-edit-round-custom')?.value || '').trim()
            : roundMode === '自动'
                ? (
                    competitionChanged
                        ? firstRoundForCompetition(competition)
                        : resolveAutomaticRoundForCompetition(competition, oldCompetition)
                )
                : roundMode;

    const opponentMode = String(
        document.getElementById('hibiya-edit-opponent-select')?.value || '自动'
    );

    let opponent = '无';

    if (!eliminatedHere) {
        if (opponentMode === '自定义') {
            opponent = String(document.getElementById('hibiya-edit-opponent-custom')?.value || '').trim();
        } else if (opponentMode === '自动') {
            opponent = randomOpponentFromPool(
                competition,
                competitionChanged ? '' : String(view.opponent || '')
            );
        } else {
            opponent = opponentMode;
        }

        if (!opponent || opponent === '无') {
            notify('对手无法确定，请重新选择。', 'warning');
            return false;
        }
    }

    const dateMode = String(
        document.getElementById('hibiya-edit-date-mode')?.value || '自动'
    );
    const timeMode = String(
        document.getElementById('hibiya-edit-time-mode')?.value || '自动'
    );

    const schedule =
        automaticScheduleForTournament(
            competition,
            round || '第一轮',
            view
        );

    const nextDate =
        dateMode === '自定义'
            ? String(document.getElementById('hibiya-edit-next-match-date')?.value || '').trim()
            : schedule.date;

    const nextTime =
        timeMode === '自定义'
            ? String(document.getElementById('hibiya-edit-next-match-time')?.value || '').trim()
            : schedule.time;

    const statusMode = String(
        document.getElementById('hibiya-edit-tournament-status')?.value || '自动'
    );

    const status =
        eliminatedHere
            ? '淘汰'
            : competitionChanged
                ? '待赛'
                : statusMode === '自动'
                    ? (view.active ? '比赛中' : '待赛')
                    : (
                        statusMode === '淘汰' && !eliminatedHere
                            ? '待赛'
                            : statusMode
                    );

    state.tournamentSchedulePreference = {
        dateMode: dateMode === '自定义' ? '自定义' : '自动',
        timeMode: timeMode === '自定义' ? '自定义' : '自动',
    };
    await saveStateToMetadata();

    const paths = {
        '篮球赛事状态.competition': competition,
        '篮球赛事状态.round': round || '第一轮',
        '篮球赛事状态.opponent': eliminatedHere ? '无' : opponent,
        '篮球赛事状态.opponent_locked': eliminatedHere ? false : true,
        '篮球赛事状态.next_match_date': eliminatedHere ? '' : (nextDate || ''),
        '篮球赛事状态.next_match_time': eliminatedHere ? '' : (nextTime || ''),
        '篮球赛事状态.status': status,
    };

    if (competitionChanged) {
        paths['篮球赛事状态.last_result'] = '无';
    }

    if (view.active) {
        paths['当前比赛状态.competition'] = competition;
        paths['当前比赛状态.round'] = round || '第一轮';
        paths['当前比赛状态.opponent'] = eliminatedHere ? '无' : opponent;
    }

    const ok = await updateMvu(paths);
    if (!ok) return false;

    if (competitionChanged) {
        state.tournamentCurrentRun = null;
        await saveStateToMetadata();
    }

    basketballTournamentDirty = false;
    tournamentEditorOriginalCompetition = competition;
    setTournamentEditorOpen(false);
    renderBasketballControl(true);
    renderImportantSchedule();

    if (eliminatedHere) {
        notify(`“${competition}”在当前世界线中已经被淘汰。`, 'warning');
    } else {
        notify(
            competitionChanged
                ? `已切换到“${competition}”：${round} · ${nextDate || '日期待定'} ${nextTime || ''}。旧赛事状态已隔离。`
                : `赛事信息已保存：${round} · ${nextDate || '日期待定'} ${nextTime || ''}。`,
            'success'
        );
    }

    return true;
}

async function autoDetermineAndLockOpponent() {
    const view = getBasketballViewState();

    if (view.active) {
        notify('比赛正在进行中，不能为下一场重新确定对手。', 'warning');
        return false;
    }

    const competition =
        String(view.tournament?.competition || view.competition || '').trim() ||
        resolveAutomaticCompetition();

    if (!competition || competition === '无') {
        notify('先确定赛事名称。', 'warning');
        return false;
    }

    if (isCompetitionEliminated(competition, view.tournament)) {
        notify(`日比谷已经从“${competition}”淘汰；请切换到其他赛事。`, 'warning');
        return false;
    }

    if (
        String(view.tournament?.status || '') === '赛事结束' &&
        tournamentMatches(view.tournament?.competition, competition)
    ) {
        notify('当前赛事已经结束，请切换到其他赛事。', 'warning');
        return false;
    }

    const staleElimination =
        String(view.tournament?.status || '') === '淘汰' &&
        !isCompetitionEliminated(competition, view.tournament);

    let round = String(view.tournament?.round || view.round || '').trim();

    if (tournamentNeedsLegacyRoundAdvance(view)) {
        round = nextTournamentRoundLabel(view.match?.round || round);

        if (!round) {
            await updateMvu({
                '篮球赛事状态.status': '赛事结束',
                '篮球赛事状态.opponent': '无',
                '篮球赛事状态.opponent_locked': false,
                '篮球赛事状态.next_match_date': '',
                '篮球赛事状态.next_match_time': '',
            });
            renderBasketballControl(true);
            notify('上一轮已经是决赛，本赛事已结束。', 'info');
            return false;
        }
    }

    if (!round || round === '无' || staleElimination) {
        round = staleElimination
            ? firstRoundForCompetition(competition)
            : resolveAutomaticRoundForCompetition(
                competition,
                view.tournament?.competition
            );
    }

    const previousOpponent =
        tournamentMatches(view.match?.competition, competition)
            ? String(view.match?.opponent || '').trim()
            : '';

    const opponent =
        randomOpponentFromPool(competition, previousOpponent);

    if (!opponent || opponent === '无') {
        notify('当前赛事没有可用的自动对手候选。', 'warning');
        return false;
    }

    const schedule =
        automaticScheduleForTournament(competition, round, view);

    const pref =
        state.tournamentSchedulePreference ||
        DEFAULT_STATE.tournamentSchedulePreference;

    const nextDate =
        pref.dateMode === '自定义' &&
        !staleElimination &&
        String(view.tournament?.next_match_date || '').trim()
            ? String(view.tournament.next_match_date).trim()
            : schedule.date;

    const nextTime =
        pref.timeMode === '自定义' &&
        !staleElimination &&
        String(view.tournament?.next_match_time || '').trim()
            ? String(view.tournament.next_match_time).trim()
            : schedule.time;

    const paths = {
        '篮球赛事状态.competition': competition,
        '篮球赛事状态.round': round,
        '篮球赛事状态.opponent': opponent,
        '篮球赛事状态.opponent_locked': true,
        '篮球赛事状态.next_match_date': nextDate || '',
        '篮球赛事状态.next_match_time': nextTime || '',
        '篮球赛事状态.status': '待赛',
        '陈予哲当前状态.basketball_status':
            `${competition} ${round}对手已确定：${opponent}，进入备赛阶段`,
    };

    if (staleElimination) {
        paths['篮球赛事状态.last_result'] = '无';
    }

    const ok = await updateMvu(paths);
    if (!ok) return false;

    renderBasketballControl(true);
    renderImportantSchedule();

    notify(
        `已为${competition} ${round}分配并锁定：${opponent}；赛程自动更新为 ${nextDate || '待定'} ${nextTime || ''}`,
        'success'
    );

    return true;
}

async function runTournamentInfoForPreparation() {
    const conflict = directorOneShotConflictReason({ source: 'basketball' });
    if (conflict) { notify(conflict, 'warning'); return false; }
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('请先退出女主幕后视角再运行赛前信息，避免备赛主线与幕后镜头互相覆盖。', 'warning');
        return false;
    }
    const view = getBasketballViewState();
    const tournament = view.tournament || {};

    if (view.active) {
        notify('比赛已经开始，赛事信息运行只用于赛前备赛剧情。', 'warning');
        return false;
    }

    const status = String(tournament.status || '').trim();

    const competition =
        String(tournament.competition || view.competition || '').trim();

    if (isCompetitionEliminated(competition, tournament)) {
        notify(`当前“${competition}”已经被淘汰，没有可运行的备赛信息。`, 'warning');
        return false;
    }

    if (
        status === '赛事结束' &&
        tournamentMatches(tournament.competition, competition)
    ) {
        notify('当前赛事已经结束，没有可运行的下一轮备赛信息。', 'warning');
        return false;
    }
    const round =
        String(tournament.round || view.round || '').trim();
    const opponent =
        String(tournament.opponent || view.opponent || '').trim();
    const date =
        String(tournament.next_match_date || '').trim();
    const time =
        String(tournament.next_match_time || '').trim();

    if (
        !competition ||
        competition === '无' ||
        !round ||
        round === '无' ||
        !opponent ||
        opponent === '无' ||
        !tournament.opponent_locked
    ) {
        notify('请先确定并锁定下一轮对手，再运行赛事信息。', 'warning');
        return false;
    }

    const ok = await updateMvu({
        '篮球赛事状态.status': '待赛',
        '陈予哲当前状态.basketball_status':
            `${competition} ${round} vs ${opponent} 已公布，正在备赛`,
    });

    if (!ok) return false;

    const scheduleText =
        [date, time].filter(Boolean).join(' ') || '比赛时间尚未完全确定';

    const instruction = [
        '【下一轮赛事信息已公开｜进入正常备赛剧情】',
        `赛事：${competition}`,
        `轮次：${round}`,
        `下一轮对手：${opponent}`,
        `下一场时间：${scheduleText}`,
        '',
        '- 以上信息已经通过赛事组织方、学校篮球部、教练或正常赛程渠道成为日比谷篮球部可以合理得知的事实。',
        '- 下一段继续“当前正常剧情”，不要直接跳到比赛日，也不要启动比赛；当前比赛active必须保持false。',
        '- 让合理知情的篮球部成员、教练和相关人员自然得知下一轮对手，并产生有内容的备赛互动。',
        '- 可以展开录像/资料分析、对手特点讨论、针对性训练、战术安排、轮换思考、训练后的校园日常，以及角色之间自然的关系互动。',
        '- 不要求一条回复把整个备赛期全部演完。保持正常时间推进，让备赛可以持续多个场景和多个聊天轮次。',
        '- 如果当前场景与篮球部距离较远，不要瞬移所有人到体育馆；应通过消息、通知、放学后的集合或最近的自然转场让信息进入剧情。',
        '- 只有合理应该知道该赛事信息的NPC才默认知情；普通无关学生不会凭空知道内部战术和教练安排。',
        '- 不要替陈予哲做重要决定。可以代行普通确认、听取安排、训练中的低风险常规动作。',
        '- 本次只是“公布对手并进入备赛”，绝对不要吹开场哨、不要跳到正式比赛、不要把下一轮提前打掉。',
        '- 正文不得提到运行按钮、导演台、MVU或后台规则。',
    ].join('\n');

    await executeOneShot(instruction, true, { source: 'basketballTournamentInfo' });

    renderBasketballControl(true);
    renderWorldStatus();

    notify(
        `已运行${round}赛事信息：${opponent}。接下来进入正常备赛剧情。`,
        'success'
    );

    return true;
}


function remainingRegulationMinutes(view) {
    const ledger = state.basketballLedger;
    const snapshot = ledger?.manualSnapshot;

    const period =
        String(snapshot?.period || view.match?.period || '第四节');
    const clockText =
        String(snapshot?.clock || view.match?.clock || '00:00');

    const clock = parseClockMinutes(clockText);
    if (clock === null) return 0;

    const quarterMap = {
        '第一节': 1,
        '第二节': 2,
        '第三节': 3,
        '第四节': 4,
    };

    if (period.includes('加时')) return Math.max(0, clock);

    const q = quarterMap[period];
    if (!q) return Math.max(0, clock);

    return Math.max(0, (4 - q) * 10 + clock);
}


const POSTGAME_STAT_FIELDS = [
    'player_points',
    'player_rebounds',
    'player_assists',
    'player_steals',
    'player_blocks',
    'player_turnovers',
    'player_fouls',
];

function readPostgameCustomStats() {
    const value = id =>
        nonNegativeInt(document.getElementById(id)?.value);

    return {
        player_points: value('hibiya-postgame-points'),
        player_rebounds: value('hibiya-postgame-rebounds'),
        player_assists: value('hibiya-postgame-assists'),
        player_steals: value('hibiya-postgame-steals'),
        player_blocks: value('hibiya-postgame-blocks'),
        player_turnovers: value('hibiya-postgame-turnovers'),
        player_fouls: value('hibiya-postgame-fouls'),
        player_stamina: clampInt(
            document.getElementById('hibiya-postgame-stamina')?.value ?? 40,
            0,
            100
        ),
    };
}

function writePostgameCustomStats(values = {}) {
    const pairs = {
        'hibiya-postgame-points': values.player_points,
        'hibiya-postgame-rebounds': values.player_rebounds,
        'hibiya-postgame-assists': values.player_assists,
        'hibiya-postgame-steals': values.player_steals,
        'hibiya-postgame-blocks': values.player_blocks,
        'hibiya-postgame-turnovers': values.player_turnovers,
        'hibiya-postgame-fouls': values.player_fouls,
        'hibiya-postgame-stamina': values.player_stamina,
    };

    for (const [id, value] of Object.entries(pairs)) {
        const el = document.getElementById(id);
        if (el) el.value = value ?? 0;
    }
}

function syncPostgameStatsEditor(fillFromCurrent = false) {
    const view = getBasketballViewState();
    const modeSelect = document.getElementById('hibiya-postgame-stats-mode');
    const customWrap = document.getElementById('hibiya-postgame-custom-wrap');

    if (modeSelect) {
        modeSelect.value =
            state.basketballPostgameStatsMode === '自定义'
                ? '自定义'
                : '自动生成';
    }

    // v3.5：自动/自定义都显示最终数据框。
    if (customWrap) customWrap.hidden = false;

    const preview = state.basketballPostgamePreview;
    const sameMatch = samePostgamePreviewMatch(preview, view);

    if (sameMatch && preview?.stats) {
        writePostgameCustomStats(preview.stats);
    } else if (state.basketballPostgameStatsMode === '自定义') {
        let values = state.basketballPostgameCustomStats || currentPostgameBaseline(view);

        if (fillFromCurrent) {
            values = currentPostgameBaseline(view);
            state.basketballPostgameCustomStats = cloneData(values);
        }

        writePostgameCustomStats(values);
    } else {
        clearPostgameEditorFields();
    }

    updatePostgamePreviewUi(view);
}


function currentPostgameBaseline(view = getBasketballViewState()) {
    const current = getAuthoritativeBasketballValues(view);

    return {
        player_points: nonNegativeInt(current.player_points),
        player_rebounds: nonNegativeInt(current.player_rebounds),
        player_assists: nonNegativeInt(current.player_assists),
        player_steals: nonNegativeInt(current.player_steals),
        player_blocks: nonNegativeInt(current.player_blocks),
        player_turnovers: nonNegativeInt(current.player_turnovers),
        player_fouls: nonNegativeInt(current.player_fouls),
        player_stamina: clampInt(current.player_stamina ?? 98, 0, 100),
    };
}

function clearPostgameEditorFields() {
    [
        'hibiya-postgame-points',
        'hibiya-postgame-rebounds',
        'hibiya-postgame-assists',
        'hibiya-postgame-steals',
        'hibiya-postgame-blocks',
        'hibiya-postgame-turnovers',
        'hibiya-postgame-fouls',
        'hibiya-postgame-stamina',
    ].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
}

function samePostgamePreviewMatch(preview, view = getBasketballViewState()) {
    if (!preview) return false;
    return String(preview.matchKey || '') === String(basketballMatchKey(view) || '');
}

function postgamePreviewValidation(view = getBasketballViewState()) {
    const preview = state.basketballPostgamePreview;

    if (!preview || !samePostgamePreviewMatch(preview, view)) {
        return {ready: false, reason: '尚未生成/建立本场赛后数据。'};
    }

    if (!preview.confirmed) {
        return {ready: false, reason: '赛后数据已生成或修改，但还没有保存确认。'};
    }

    const current = getAuthoritativeBasketballValues(view);
    const validation = validateCustomPostgameStats(preview.stats || {}, current);

    if (!validation.ok) {
        return {
            ready: false,
            reason: '实时比赛数据已经超过已保存的赛后预览，请重新生成或修改后再次保存。',
        };
    }

    return {ready: true, reason: '赛后数据已保存，可以提交赛果。'};
}

function updatePostgamePreviewUi(view = getBasketballViewState()) {
    const preview = state.basketballPostgamePreview;
    const sameMatch = samePostgamePreviewMatch(preview, view);
    const validation = postgamePreviewValidation(view);
    const status = document.getElementById('hibiya-postgame-preview-status');

    if (status) {
        status.classList.toggle('is-ready', validation.ready);
        status.classList.toggle('is-dirty', sameMatch && !validation.ready);

        if (!sameMatch) {
            status.textContent =
                state.basketballPostgameStatsMode === '自动生成'
                    ? '尚未生成自动赛后数据预览。'
                    : '自定义赛后数据尚未保存。';
        } else {
            status.textContent = validation.ready
                ? '✓ 赛后数据已保存确认，下方赛果按钮与“结束比赛·自动模拟”已解锁。'
                : `● ${validation.reason}`;
        }
    }

    const generateButton = document.getElementById('hibiya-postgame-generate');
    if (generateButton) {
        generateButton.textContent =
            state.basketballPostgameStatsMode === '自动生成'
                ? (sameMatch ? '重新生成预览' : '生成自动预览')
                : '填入当前数据';
    }
}

async function generatePostgameStatsPreview() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('只有比赛进行中才能准备赛后个人数据。', 'warning');
        return false;
    }

    let stats;
    let source;

    if (state.basketballPostgameStatsMode === '自定义') {
        stats = currentPostgameBaseline(view);
        source = '自定义';
    } else {
        // 预览只生成个人数据，不提前锁定胜负。
        const simulation = estimateAutomaticSimulation(view);
        const projectedFinal =
            simulateForcedTerminalSnapshot(simulation.result, view).final;

        stats = simulateAutomaticPlayerFinalStats(
            simulation.result,
            view,
            projectedFinal
        );
        source = '自动生成';
    }

    state.basketballPostgamePreview = {
        matchKey: basketballMatchKey(view),
        source,
        stats: cloneData(stats),
        confirmed: false,
        generatedAt: Date.now(),
    };

    state.basketballPostgameCustomStats = cloneData(stats);

    await saveStateToMetadata();
    writePostgameCustomStats(stats);
    updatePostgamePreviewUi(view);

    notify(
        source === '自动生成'
            ? '已生成赛后个人数据预览。你可以直接修改，确认后点击“保存赛后数据”。'
            : '已填入当前实时累计数据，请补全最终值后保存。',
        'success'
    );
    return true;
}

async function savePostgameStatsPreview() {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('当前比赛不能保存赛后数据。', 'warning');
        return false;
    }

    const stats = readPostgameCustomStats();
    const current = getAuthoritativeBasketballValues(view);
    const validation = validateCustomPostgameStats(stats, current);

    if (!validation.ok) {
        notify(validation.message, 'warning');
        return false;
    }

    state.basketballPostgameCustomStats = cloneData(stats);
    state.basketballPostgamePreview = {
        matchKey: basketballMatchKey(view),
        source: state.basketballPostgameStatsMode,
        stats: cloneData(stats),
        confirmed: true,
        generatedAt: state.basketballPostgamePreview?.generatedAt || Date.now(),
        confirmedAt: Date.now(),
    };

    await saveStateToMetadata();
    renderBasketballControl(true);

    notify(
        '赛后个人数据已保存。现在可以直接胜/负，或使用“结束比赛·自动模拟”。',
        'success'
    );
    return true;
}

async function resetPostgameStatsPreview() {
    const view = getBasketballViewState();
    state.basketballPostgamePreview = null;

    if (state.basketballPostgameStatsMode === '自定义') {
        const baseline = currentPostgameBaseline(view);
        state.basketballPostgameCustomStats = cloneData(baseline);
        writePostgameCustomStats(baseline);
    } else {
        clearPostgameEditorFields();
    }

    await saveStateToMetadata();
    updatePostgamePreviewUi(view);
    notify('赛后数据预览已重置。', 'info');
    return true;
}

function markPostgamePreviewDirty() {
    const view = getBasketballViewState();
    const stats = readPostgameCustomStats();

    state.basketballPostgameCustomStats = cloneData(stats);
    state.basketballPostgamePreview = {
        matchKey: basketballMatchKey(view),
        source: state.basketballPostgameStatsMode,
        stats: cloneData(stats),
        confirmed: false,
        generatedAt: state.basketballPostgamePreview?.generatedAt || Date.now(),
    };

    updatePostgamePreviewUi(view);
}

function validateCustomPostgameStats(custom, current) {
    for (const field of POSTGAME_STAT_FIELDS) {
        if (
            nonNegativeInt(custom[field]) <
            nonNegativeInt(current[field])
        ) {
            return {
                ok: false,
                field,
                message:
                    '自定义赛后数据不能小于本场已经确认的实时累计数据。',
            };
        }
    }

    return {ok: true};
}

function randomIntInclusive(min, max) {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    if (high <= low) return low;
    return low + Math.floor(randomUnit() * (high - low + 1));
}

function simulateAutomaticPlayerFinalStats(result, view, finalScore) {
    const current = getAuthoritativeBasketballValues(view);
    const remaining = Math.max(0, remainingRegulationMinutes(view));

    const currentCoreSum =
        nonNegativeInt(current.player_points) +
        nonNegativeInt(current.player_rebounds) +
        nonNegativeInt(current.player_assists) +
        nonNegativeInt(current.player_steals) +
        nonNegativeInt(current.player_blocks);

    // 如果比赛已经进行了相当一段时间但统计仍接近全0，
    // 视为“此前没有追踪个人数据”，自动补成合理完整赛后数据，
    // 而不是把0当作真实表现。
    const likelyUntracked =
        currentCoreSum <= 1 &&
        (
            remaining <= 25 ||
            nonNegativeInt(current.hibiya_score) >= 15
        );

    const teamPoints = Math.max(
        1,
        nonNegativeInt(finalScore.hibiya_score)
    );

    let targetPoints;

    if (likelyUntracked) {
        // 常态18%~39%球队得分，约8%机会出现爆发局。
        let share = 0.18 + randomUnit() * 0.21;

        if (randomUnit() < 0.08) {
            share = 0.40 + randomUnit() * 0.18;
        }

        targetPoints = Math.round(teamPoints * share);
    } else {
        const scoringPerMinute =
            0.28 + randomUnit() * 0.55;

        targetPoints =
            nonNegativeInt(current.player_points) +
            Math.round(remaining * scoringPerMinute);
    }

    targetPoints = Math.max(
        nonNegativeInt(current.player_points),
        Math.min(teamPoints, targetPoints)
    );

    const generateCountingStat = (
        currentValue,
        fullMin,
        fullMax,
        perMinuteMin,
        perMinuteMax
    ) => {
        const currentInt = nonNegativeInt(currentValue);

        if (likelyUntracked) {
            return Math.max(
                currentInt,
                randomIntInclusive(fullMin, fullMax)
            );
        }

        const add = Math.round(
            remaining *
            (perMinuteMin + randomUnit() * (perMinuteMax - perMinuteMin))
        );

        return Math.max(currentInt, currentInt + add);
    };

    let rebounds = generateCountingStat(
        current.player_rebounds,
        4, 11,
        0.07, 0.18
    );
    let assists = generateCountingStat(
        current.player_assists,
        2, 9,
        0.05, 0.14
    );
    let steals = generateCountingStat(
        current.player_steals,
        0, 4,
        0.01, 0.05
    );
    let blocks = generateCountingStat(
        current.player_blocks,
        0, 3,
        0.005, 0.035
    );
    let turnovers = generateCountingStat(
        current.player_turnovers,
        1, 5,
        0.015, 0.06
    );
    let fouls = generateCountingStat(
        current.player_fouls,
        1, 4,
        0.01, 0.045
    );

    // 小概率出现双十级的非得分统计，但不机械刷三双。
    if (likelyUntracked && randomUnit() < 0.10) {
        if (randomUnit() < 0.52) rebounds = Math.max(rebounds, randomIntInclusive(10, 14));
        else assists = Math.max(assists, randomIntInclusive(10, 12));
    }

    const currentStamina =
        clampInt(current.player_stamina ?? 98, 0, 100);

    const stamina =
        likelyUntracked
            ? randomIntInclusive(28, 58)
            : clampInt(
                currentStamina -
                Math.max(1, Math.round(remaining * (0.7 + randomUnit() * 0.7))),
                8,
                100
            );

    return {
        player_points: targetPoints,
        player_rebounds: rebounds,
        player_assists: assists,
        player_steals: steals,
        player_blocks: blocks,
        player_turnovers: turnovers,
        player_fouls: Math.min(5, fouls),
        player_stamina: stamina,
    };
}

function resolveTerminalPlayerStats(result, view, finalScore) {
    const validation = postgamePreviewValidation(view);

    if (!validation.ready) {
        return {
            ok: false,
            message:
                `${validation.reason} 请先在“本轮赛果控制”生成/填写数据并保存确认。`,
        };
    }

    const preview = state.basketballPostgamePreview;

    return {
        ok: true,
        mode:
            preview.source === '自动生成'
                ? '自动预览已确认'
                : '自定义已确认',
        stats: cloneData(preview.stats),
    };
}

function buildFinalGameReactionInstruction({
    result,
    competition,
    round,
    opponent,
    final,
    tier,
}) {
    const resultWord =
        result === '胜' ? '获胜' : '失利';

    const socialRules = {
        normal: [
            '- 赛后重点放在队内、现场和学校熟人层面的正常讨论，不要制造全国级热度。',
        ],
        notable: [
            '- 赛后应出现校内和东京高中篮球圈的明显讨论，现场短视频/赛事账号或熟人社媒可以出现一定传播。',
        ],
        star: [
            '- 赛后必须体现明显的高中篮球圈传播：现场剪辑、赛事账号、TikTok/Instagram/X上的短视频和评论会持续扩散，并有媒体或篮球相关账号主动关注。',
            '- 可以有赛后采访、其他球队教练或球员认真讨论陈予哲，并在后续比赛针对他准备。',
        ],
        explosive: [
            '- 这是明显出圈的比赛。TikTok、Instagram、X等平台应出现大量现场片段、剪辑、转发和讨论；东京乃至全国高中篮球圈都会注意。',
            '- 赛后应有真实的采访/媒体请求、球探或篮球相关人士关注；其他强校教练、青年体系或俱乐部相关人员会主动打听，但必须遵守现实制度。',
        ],
        historic: [
            '- 这是足以形成轰动的异常表现。赛后社交媒体传播必须成为明确余波：多个角度的现场视频、剪辑、讨论串、赛事媒体报道会快速扩散。',
            '- 媒体采访、篮球圈专业讨论、青年队/B.LEAGUE体系/大学及其他教练球探的关注都应明显出现，并延续到之后数日；现实招募和转学规则仍必须遵守。',
        ],
    };

    return [
        '',
        '【本场人物与社会反应必须落地】',
        `终场：日比谷 ${final.hibiya_score}:${final.opponent_score} ${opponent}，日比谷${resultWord}。`,
        `陈予哲：${final.player_points}分 ${final.player_rebounds}板 ${final.player_assists}助 ${final.player_steals}断 ${final.player_blocks}帽 ${final.player_turnovers}失误 ${final.player_fouls}犯规。`,
        `表现等级：${tier.label}。`,
        '- 补写终场过程时不能只写陈予哲和持球者。至少自然覆盖：场上队友/对手、替补席/教练、现场观众三层中的两层；重大节点应出现真实声浪、安静、嘘声、掌声、替补席起身或对方调整。',
        '- 终场后必须有对本场数据的具体认知：队友、教练和对手对其表现的评价要和真实统计相匹配，不能面对高分/全面数据仍像普通比赛一样无动于衷。',
        '- 如果有合理已经到场的核心女角色，可以描写她们看完整场后的具体反应；不要为了反应戏突然把原本不在场的人瞬移进看台。',
        ...(socialRules[tier.id] || socialRules.normal),
        '- 外界反应只与真实表现和赛事重要性匹配，不得为了爽感让普通一场10分比赛全国爆火；反过来，真正40分、50分级别的异常表现也不能被所有人当成平平无奇。',
        '- 正文不得提到表现等级、后台阈值、导演台或自动生成数据。',
    ].join('\n');
}

function simulateForcedTerminalSnapshot(result, view) {
    const current = getAuthoritativeBasketballValues(view);
    const minutes = Math.max(0.2, remainingRegulationMinutes(view));

    let home = nonNegativeInt(current.hibiya_score);
    let away = nonNegativeInt(current.opponent_score);

    // 剩余阶段双方合理增量，保守处理，避免突然刷几十上百分。
    const expectedEach = Math.max(1, Math.round(minutes * 1.45));
    const variance = Math.max(1, Math.round(minutes * 0.35));

    let homeAdd = Math.max(
        0,
        expectedEach + Math.floor((randomUnit() * 2 - 1) * variance)
    );
    let awayAdd = Math.max(
        0,
        expectedEach + Math.floor((randomUnit() * 2 - 1) * variance)
    );

    let finalHome = home + homeAdd;
    let finalAway = away + awayAdd;

    if (result === '胜') {
        if (finalHome <= finalAway) {
            finalHome = finalAway + 1 + Math.floor(randomUnit() * 6);
        }
    } else {
        if (finalAway <= finalHome) {
            finalAway = finalHome + 1 + Math.floor(randomUnit() * 6);
        }
    }

    const period =
        String(view.match?.period || '').includes('加时')
            ? String(view.match?.period || '加时赛')
            : '第四节';

    return {
        start: {
            period: String(
                state.basketballLedger?.manualSnapshot?.period ||
                view.match?.period ||
                '当前节次'
            ),
            clock: String(
                state.basketballLedger?.manualSnapshot?.clock ||
                view.match?.clock ||
                '当前时间'
            ),
            hibiya_score: home,
            opponent_score: away,
        },
        final: {
            period,
            clock: '00:00',
            hibiya_score: finalHome,
            opponent_score: finalAway,
            player_points: nonNegativeInt(current.player_points),
            player_rebounds: nonNegativeInt(current.player_rebounds),
            player_assists: nonNegativeInt(current.player_assists),
            player_steals: nonNegativeInt(current.player_steals),
            player_blocks: nonNegativeInt(current.player_blocks),
            player_turnovers: nonNegativeInt(current.player_turnovers),
            player_fouls: nonNegativeInt(current.player_fouls),
            player_stamina: clampInt(
                Math.max(0, Number(current.player_stamina ?? 98) - Math.max(1, Math.round(minutes * 0.8))),
                0,
                100
            ),
        },
    };
}

async function finalizeBasketballResultImmediately(result, source = 'forced_result') {
    const conflict = directorOneShotConflictReason({ source: 'basketball' });
    if (conflict) { notify(conflict, 'warning'); return false; }
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('请先返回陈予哲主线再固定比赛终场，避免幕后镜头与比赛账本时间线冲突。', 'warning');
        return false;
    }
    const view = getBasketballViewState();

    if (!state.basketballLedger?.active) {
        notify('当前没有正在进行的比赛。', 'warning');
        return false;
    }

    const snapshot = simulateForcedTerminalSnapshot(result, view);
    const fallbackElapsedMinutes = Math.max(
        1,
        Math.round(Math.max(0.2, remainingRegulationMinutes(view)) * 1.7)
    );

    const resolvedStats =
        resolveTerminalPlayerStats(
            result,
            view,
            snapshot.final
        );

    if (!resolvedStats.ok) {
        notify(resolvedStats.message || '赛后个人数据无效。', 'warning');
        return false;
    }

    const final = {
        ...snapshot.final,
        ...resolvedStats.stats,
    };

    // 自定义分数若高于原自动终场队分，自动抬高球队终场分数，
    // 再保证最终赛果仍符合“胜/负”。
    if (final.player_points > final.hibiya_score) {
        final.hibiya_score =
            final.player_points +
            randomIntInclusive(8, 24);

        if (
            result === '负' &&
            final.opponent_score <= final.hibiya_score
        ) {
            final.opponent_score =
                final.hibiya_score +
                randomIntInclusive(1, 8);
        }

        if (
            result === '胜' &&
            final.hibiya_score <= final.opponent_score
        ) {
            final.hibiya_score =
                final.opponent_score +
                randomIntInclusive(1, 8);
        }
    }

    const competition = String(view.competition || '当前赛事');
    const opponent = String(view.opponent || '当前对手');
    const completedRound =
        String(
            view.match?.round ||
            view.round ||
            view.tournament?.round ||
            '当前轮次'
        );

    const postWin =
        result === '胜'
            ? buildPostWinTournamentAdvance(view)
            : null;

    const nextTournamentStatus =
        result === '胜'
            ? (
                postWin.finished
                    ? '赛事结束'
                    : '晋级'
            )
            : '淘汰';

    const paths = {
        '当前比赛状态.active': false,
        '当前比赛状态.result': result,
        '当前比赛状态.period': final.period,
        '当前比赛状态.clock': final.clock,
        '当前比赛状态.hibiya_score': final.hibiya_score,
        '当前比赛状态.opponent_score': final.opponent_score,
        '当前比赛状态.player_points': final.player_points,
        '当前比赛状态.player_rebounds': final.player_rebounds,
        '当前比赛状态.player_assists': final.player_assists,
        '当前比赛状态.player_steals': final.player_steals,
        '当前比赛状态.player_blocks': final.player_blocks,
        '当前比赛状态.player_turnovers': final.player_turnovers,
        '当前比赛状态.player_fouls': final.player_fouls,
        '当前比赛状态.player_stamina': final.player_stamina,
        '当前比赛状态.match_notes':
            `终场：${competition} vs ${opponent}，最终` +
            `${final.hibiya_score}:${final.opponent_score}，日比谷${result === '胜' ? '获胜' : '失利'}；` +
            `陈予哲${final.player_points}分${final.player_rebounds}板${final.player_assists}助` +
            `${final.player_steals}断${final.player_blocks}帽。`,
        '篮球赛事状态.last_result': result,

        // 当前比赛结束以后，赛事层立即切换到“下一轮”。
        // 当前比赛状态仍保留本场已完成轮次，作为历史记录。
        '篮球赛事状态.round':
            result === '胜'
                ? postWin.nextRound
                : (view.tournament?.round || view.round || '无'),
        '篮球赛事状态.opponent':
            result === '胜' ? '无' : opponent,
        '篮球赛事状态.opponent_locked':
            result === '胜' ? false : !!view.tournament?.opponent_locked,
        '篮球赛事状态.next_match_date':
            result === '胜' ? (postWin.nextDate || '') : (view.tournament?.next_match_date || ''),
        '篮球赛事状态.next_match_time':
            result === '胜'
                ? (postWin.nextTime || '')
                : (view.tournament?.next_match_time || ''),
        '篮球赛事状态.status':
            nextTournamentStatus,

        '陈予哲当前状态.basketball_status':
            result === '胜'
                ? (
                    postWin.finished
                        ? `${competition} 已完成，日比谷本轮获胜`
                        : `${competition} ${postWin.nextRound}待赛，下一轮对手尚未确定`
                )
                : `${competition} vs ${opponent} 已终场，日比谷失利`,
        '世界状态.current_scene':
            `${competition} · ${view.round || '当前轮次'}：日比谷高校 vs ${opponent}，比赛终场`,
    };

    if (result === '负') {
        const existing =
            String(view.tournament?.eliminated_competitions || '无')
                .split('、')
                .map(x => x.trim())
                .filter(x => x && x !== '无');

        if (!existing.includes(competition)) existing.push(competition);

        paths['篮球赛事状态.eliminated_competitions'] =
            existing.length ? existing.join('、') : '无';
    }

    const ok = await updateMvu(paths);
    if (!ok) return false;

    state.basketballLedger.values = {
        ...state.basketballLedger.values,
        hibiya_score: final.hibiya_score,
        opponent_score: final.opponent_score,
        player_points: final.player_points,
        player_rebounds: final.player_rebounds,
        player_assists: final.player_assists,
        player_steals: final.player_steals,
        player_blocks: final.player_blocks,
        player_turnovers: final.player_turnovers,
        player_fouls: final.player_fouls,
        player_stamina: final.player_stamina,
    };
    state.basketballLedger.active = false;
    state.basketballLedger.finalResult = result;
    state.basketballLedger.finalizedAt = Date.now();
    state.basketballLedger.manualSnapshot = null;

    const performanceTier =
        basketballPerformanceTier(final);

    state.basketballLastGameImpact = {
        competition,
        round: completedRound,
        opponent,
        result,
        finalScore: `${final.hibiya_score}:${final.opponent_score}`,
        stats: {
            player_points: final.player_points,
            player_rebounds: final.player_rebounds,
            player_assists: final.player_assists,
            player_steals: final.player_steals,
            player_blocks: final.player_blocks,
            player_turnovers: final.player_turnovers,
            player_fouls: final.player_fouls,
        },
        tier: performanceTier,
        statsMode: resolvedStats.mode,
        createdAt: Date.now(),
    };

    registerTournamentFinishedGame({
        view,
        result,
        final,
        completedRound,
        nextStatus: nextTournamentStatus,
    });

    state.basketballEnding = false;
    state.basketballOutcomeTarget = null;

    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderBasketballControl(true);
    renderWorldStatus();

    const resultWord = result === '胜' ? '获胜' : '失利';

    const instruction = [
        '【固定终场事实｜只补写从当前局面到终场的过程】',
        `原起点：${snapshot.start.period} ${snapshot.start.clock}，日比谷 ${snapshot.start.hibiya_score}:${snapshot.start.opponent_score} ${opponent}。`,
        `固定终场：${final.period} 00:00，日比谷 ${final.hibiya_score}:${final.opponent_score} ${opponent}，日比谷${resultWord}。`,
        '- 导演台已经把比赛正式终场写入世界事实。你不能再继续停留在原节次，也不能改变上述固定终场比分和结果。',
        '- 本回复只需要用压缩但合理的方式补写“原起点 → 终场”之间的剩余比赛过程。',
        '- 保留少量关键攻防、暂停、追分或稳住局面的节点即可，不要逐回合打完整个剩余时间。',
        '- 同一回复必须出现终场哨并完成比赛后的即时反应。',
        `- 陈予哲固定终场数据：${final.player_points}分 / ${final.player_rebounds}篮板 / ${final.player_assists}助攻 / ${final.player_steals}抢断 / ${final.player_blocks}盖帽 / ${final.player_turnovers}失误 / ${final.player_fouls}犯规。剩余过程必须与这套最终统计相容。`,
        '- 不得回到比赛更早阶段，不得引用旧聊天中过时的比分。',
        buildFinalGameReactionInstruction({
            result,
            competition,
            round: String(view.round || '当前轮次'),
            opponent,
            final,
            tier: performanceTier,
        }),
        '- 正文不得提到固定终场、导演台或后台规则。',
    ].join('\n');

    await executeOneShot(
        instruction,
        true,
        {
            source: 'basketballForcedFinish',
            timePolicy: 'basketball_clock',
            fallbackElapsedMinutes,
        }
    );

    notify(
        `本场已固定为日比谷${resultWord}；陈予哲终场数据：${final.player_points}分 ${final.player_rebounds}板 ${final.player_assists}助。AI正在补写终场与现场/赛后反应。`,
        'success'
    );
    return true;
}

async function setBasketballOutcomeTarget(result) {
    const view = getBasketballViewState();
    const locks = getBasketballLockState(view);

    if (!locks.matchControlsEnabled) {
        notify('只有比赛进行中才能直接指定最终赛果。', 'warning');
        return false;
    }

    if (!view.opponent || view.opponent === '无') {
        notify('当前还没有锁定对手。', 'warning');
        return false;
    }

    const previewState =
        postgamePreviewValidation(view);

    if (!previewState.ready) {
        notify(
            `${previewState.reason} 请先生成/修改并保存赛后个人数据。`,
            'warning'
        );
        return false;
    }

    return finalizeBasketballResultImmediately(result, 'forced_result');
}

async function clearBasketballOutcomeTarget(reason = '') {
    if (!state.basketballOutcomeTarget) return false;

    state.basketballOutcomeTarget = null;
    state.basketballEnding = false;
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderBasketballControl(true);

    if (reason) notify(reason, 'info');
    return true;
}

async function syncBasketballOutcomeTarget() {
    const target = state.basketballOutcomeTarget;
    if (!target) return false;

    const view = getBasketballViewState();
    const result = String(view.match.result || '').trim();

    if (state.basketballLedger?.active && !target.started) {
        target.started = true;
        state.basketballOutcomeTarget = target;
        await saveStateToMetadata();
        return true;
    }

    if (target.started && !view.rawActive && (result === '胜' || result === '负')) {
        const expected = target.result;
        const matched = result === expected;

        if (state.basketballLedger?.active) {
            state.basketballLedger.active = false;
            state.basketballLedger.finalResult = result;
            state.basketballLedger.updatedAt = Date.now();
        }

        state.basketballOutcomeTarget = null;
        state.basketballEnding = false;
        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderBasketballControl(true);

        notify(
            matched
                ? '本场赛果目标已完成，导演约束自动解除。'
                : '本场已结束，但实际MVU赛果与导演目标不同；约束已解除，请检查该轮剧情。',
            matched ? 'success' : 'warning'
        );

        return true;
    }

    return false;
}



function historyEscape(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function tournamentSeasonLabel(dateText = '') {
    const explicit =
        String(dateText || '').match(/^(\d{4})-/)?.[1];

    if (explicit) return `${explicit}赛季`;

    const worldDate =
        String(
            getBasketballViewState()?.stat?.世界状态?.date ||
            ''
        );

    const year =
        worldDate.match(/^(\d{4})-/)?.[1];

    return year ? `${year}赛季` : '当前赛季';
}

function tournamentHistoryPlacement(result, completedRound, status) {
    const round =
        String(completedRound || '').trim();

    if (
        result === '胜' &&
        (
            round === '决赛' ||
            String(status || '') === '赛事结束'
        )
    ) {
        return {
            placement: '冠军',
            finishRound: round || '决赛',
        };
    }

    if (result === '负' && round === '决赛') {
        return {
            placement: '亚军',
            finishRound: '决赛',
        };
    }

    if (result === '负') {
        return {
            placement:
                round && round !== '无'
                    ? `${round}止步`
                    : '淘汰',
            finishRound:
                round && round !== '无'
                    ? round
                    : '未知轮次',
        };
    }

    return {
        placement: '晋级中',
        finishRound: round || '当前轮次',
    };
}

function inferTournamentQualification(competition, placement) {
    const comp = String(competition || '');
    const place = String(placement || '');

    if (comp === '关东大会东京预选' && place === '冠军') {
        return '获得关东大会参赛资格';
    }

    if (
        comp === 'Inter-High东京预选' &&
        ['冠军', '亚军'].includes(place)
    ) {
        return '获得全国Inter-High参赛资格';
    }

    if (
        comp === 'Winter Cup东京第二次预选' &&
        place === '冠军'
    ) {
        return '获得Winter Cup全国赛参赛资格';
    }

    if (
        comp === '新人战支部预选' &&
        place === '冠军'
    ) {
        return '获得新人战本大会参赛资格';
    }

    if (
        comp === '新人战本大会' &&
        place === '冠军'
    ) {
        return '获得关东新人大会参赛资格';
    }

    return '';
}

function ensureTournamentCurrentRun(view = getBasketballViewState()) {
    const competition =
        String(
            view.tournament?.competition ||
            view.competition ||
            ''
        ).trim();

    if (!competition || competition === '无') {
        return null;
    }

    let run = state.tournamentCurrentRun;

    if (
        !run ||
        !tournamentMatches(
            run.competition,
            competition
        )
    ) {
        run = {
            id:
                `tournament_${Date.now()}_` +
                Math.random().toString(36).slice(2, 8),
            season:
                tournamentSeasonLabel(
                    view.tournament?.next_match_date
                ),
            competition,
            startedAt:
                String(
                    view.stat?.世界状态?.date ||
                    view.tournament?.next_match_date ||
                    ''
                ),
            wins: 0,
            losses: 0,
            games: [],
            qualification: '',
            completed: false,
        };

        state.tournamentCurrentRun = run;
    }

    return run;
}

function tournamentHistoryUpsert(record) {
    if (!record?.id) return false;

    if (!Array.isArray(state.tournamentHistory)) {
        state.tournamentHistory = [];
    }

    const index =
        state.tournamentHistory.findIndex(
            item => item?.id === record.id
        );

    if (index >= 0) {
        state.tournamentHistory[index] =
            cloneData(record);
    } else {
        state.tournamentHistory.push(
            cloneData(record)
        );
    }

    state.tournamentHistory =
        state.tournamentHistory.slice(-80);

    return true;
}

function tournamentGameSignature(game) {
    if (!game) return '';

    return [
        game.round || '',
        game.opponent || '',
        game.finalScore || '',
        game.result || '',
    ].join('|');
}

function registerTournamentFinishedGame({
    view,
    result,
    final,
    completedRound,
    nextStatus,
}) {
    const run =
        ensureTournamentCurrentRun(view);

    if (!run) return null;

    if (!Array.isArray(run.games)) {
        run.games = [];
    }

    const opponent =
        String(
            view.opponent ||
            view.match?.opponent ||
            '当前对手'
        );

    const game = {
        round:
            String(
                completedRound ||
                view.match?.round ||
                view.round ||
                '当前轮次'
            ),
        opponent,
        result,
        finalScore:
            `${nonNegativeInt(final.hibiya_score)}:${nonNegativeInt(final.opponent_score)}`,
        date:
            String(
                view.stat?.世界状态?.date ||
                view.tournament?.next_match_date ||
                ''
            ),
        playerStats: {
            points:
                nonNegativeInt(final.player_points),
            rebounds:
                nonNegativeInt(final.player_rebounds),
            assists:
                nonNegativeInt(final.player_assists),
            steals:
                nonNegativeInt(final.player_steals),
            blocks:
                nonNegativeInt(final.player_blocks),
            turnovers:
                nonNegativeInt(final.player_turnovers),
            fouls:
                nonNegativeInt(final.player_fouls),
        },
    };

    const signature =
        tournamentGameSignature(game);

    const duplicate =
        run.games.some(
            item =>
                tournamentGameSignature(item) ===
                signature
        );

    if (!duplicate) {
        run.games.push(game);

        if (result === '胜') {
            run.wins =
                nonNegativeInt(run.wins) + 1;
        } else if (result === '负') {
            run.losses =
                nonNegativeInt(run.losses) + 1;
        }
    }

    const placement =
        tournamentHistoryPlacement(
            result,
            game.round,
            nextStatus
        );

    const finished =
        result === '负' ||
        placement.placement === '冠军' ||
        String(nextStatus || '') === '赛事结束';

    if (finished) {
        run.completed = true;
        run.finishedAt =
            String(
                view.stat?.世界状态?.date ||
                ''
            );
        run.placement =
            placement.placement;
        run.finishRound =
            placement.finishRound;
        run.lastGame =
            cloneData(
                run.games[
                    run.games.length - 1
                ]
            );
        run.qualification =
            inferTournamentQualification(
                run.competition,
                run.placement
            );

        tournamentHistoryUpsert(run);
        state.tournamentCurrentRun = null;
    }

    return cloneData(run);
}

function registerNaturalTournamentFinishIfNeeded(view = getBasketballViewState()) {
    const result =
        String(view.match?.result || '').trim();

    if (!['胜', '负'].includes(result)) {
        return false;
    }

    const ledgerValues =
        state.basketballLedger?.values || {};

    const final = {
        hibiya_score:
            nonNegativeInt(
                ledgerValues.hibiya_score ??
                view.match?.hibiya_score ??
                0
            ),
        opponent_score:
            nonNegativeInt(
                ledgerValues.opponent_score ??
                view.match?.opponent_score ??
                0
            ),
        player_points:
            nonNegativeInt(
                ledgerValues.player_points ??
                view.match?.player_points ??
                0
            ),
        player_rebounds:
            nonNegativeInt(
                ledgerValues.player_rebounds ??
                view.match?.player_rebounds ??
                0
            ),
        player_assists:
            nonNegativeInt(
                ledgerValues.player_assists ??
                view.match?.player_assists ??
                0
            ),
        player_steals:
            nonNegativeInt(
                ledgerValues.player_steals ??
                view.match?.player_steals ??
                0
            ),
        player_blocks:
            nonNegativeInt(
                ledgerValues.player_blocks ??
                view.match?.player_blocks ??
                0
            ),
        player_turnovers:
            nonNegativeInt(
                ledgerValues.player_turnovers ??
                view.match?.player_turnovers ??
                0
            ),
        player_fouls:
            nonNegativeInt(
                ledgerValues.player_fouls ??
                view.match?.player_fouls ??
                0
            ),
    };

    const completedRound =
        String(
            view.match?.round ||
            view.round ||
            view.tournament?.round ||
            '当前轮次'
        );

    const nextStatus =
        String(
            view.tournament?.status ||
            (
                result === '负'
                    ? '淘汰'
                    : '晋级'
            )
        );

    registerTournamentFinishedGame({
        view,
        result,
        final,
        completedRound,
        nextStatus,
    });

    return true;
}

function tournamentHistoryPromptLines() {
    const records =
        Array.isArray(state.tournamentHistory)
            ? state.tournamentHistory
            : [];

    if (!records.length) return [];

    const recent =
        records.slice(-8);

    const lines =
        recent.map(record => {
            const last =
                record.lastGame ||
                record.games?.[
                    record.games.length - 1
                ];

            const recordText =
                `${nonNegativeInt(record.wins)}胜` +
                `${nonNegativeInt(record.losses)}负`;

            const lastText =
                last
                    ? `${last.round || '最后一场'} vs ${last.opponent || '对手'} ${last.finalScore || ''}`
                    : '无最后一场记录';

            const qualification =
                record.qualification
                    ? `；${record.qualification}`
                    : '';

            return (
                `- ${record.season || '当前赛季'}｜${record.competition}｜` +
                `最终成绩：${record.placement || record.finishRound || '已结束'}｜` +
                `战绩：${recordText}｜最后一场：${lastText}${qualification}`
            );
        });

    return [
        '',
        '【日比谷篮球赛事履历｜过去客观事实】',
        '- 下列赛事已经结束，其结果不会因为当前赛事切换而改变。',
        ...lines,
        '- 合理知情的媒体、教练、球员、同学在回顾过去赛事时，应优先引用这些真实结果；不得临时编造另一套冠军、名次或总战绩。',
    ];
}

function tournamentHistoryListHtml() {
    const history =
        Array.isArray(state.tournamentHistory)
            ? [...state.tournamentHistory].reverse()
            : [];

    if (!history.length) {
        return `
            <div class="hibiya-history-empty">
                暂无已完成赛事记录。正式赛事结束或被淘汰后，会自动写入这里。
            </div>
        `;
    }

    return history.map(record => {
        const last =
            record.lastGame ||
            record.games?.[
                record.games.length - 1
            ];

        const qualification =
            record.qualification
                ? `
                    <div class="hibiya-history-qualification">
                        ${historyEscape(record.qualification)}
                    </div>
                `
                : '';

        const games =
            Array.isArray(record.games)
                ? record.games
                : [];

        return `
            <details
                class="hibiya-history-item"
                data-tournament-history-id="${historyEscape(record.id)}"
            >
                <summary>
                    <span class="hibiya-history-title">
                        <small>${historyEscape(record.season || '当前赛季')}</small>
                        <b>${historyEscape(record.competition || '赛事')}</b>
                    </span>
                    <span class="hibiya-history-placement">
                        ${historyEscape(record.placement || record.finishRound || '已结束')}
                    </span>
                </summary>

                <div class="hibiya-history-detail">
                    <div class="hibiya-history-grid">
                        <div>
                            <small>最终成绩</small>
                            <strong>${historyEscape(record.placement || '已结束')}</strong>
                        </div>
                        <div>
                            <small>赛事战绩</small>
                            <strong>${nonNegativeInt(record.wins)}胜${nonNegativeInt(record.losses)}负</strong>
                        </div>
                        <div>
                            <small>完成轮次</small>
                            <strong>${historyEscape(record.finishRound || '未知')}</strong>
                        </div>
                        <div>
                            <small>最后一场</small>
                            <strong>${
                                last
                                    ? historyEscape(
                                        `${last.opponent || '对手'} · ${last.finalScore || ''}`
                                    )
                                    : '无'
                            }</strong>
                        </div>
                    </div>

                    ${qualification}

                    ${
                        games.length
                            ? `
                                <div class="hibiya-history-games">
                                    ${games.map(game => `
                                        <div class="hibiya-history-game">
                                            <span>${historyEscape(game.round || '')}</span>
                                            <span>vs ${historyEscape(game.opponent || '对手')}</span>
                                            <span>${historyEscape(game.finalScore || '')}</span>
                                            <b class="${game.result === '胜' ? 'is-win' : 'is-loss'}">
                                                ${game.result === '胜' ? '胜' : '负'}
                                            </b>
                                        </div>
                                    `).join('')}
                                </div>
                            `
                            : ''
                    }

                    <button
                        type="button"
                        class="hibiya-history-edit"
                        data-tournament-history-edit="${historyEscape(record.id)}"
                    >
                        修正赛事记录
                    </button>
                </div>
            </details>
        `;
    }).join('');
}

function tournamentHistoryRenderSignature() {
    const history =
        Array.isArray(state.tournamentHistory)
            ? state.tournamentHistory
            : [];

    return JSON.stringify(
        history.map(record => ({
            id: record?.id || '',
            season: record?.season || '',
            competition: record?.competition || '',
            placement: record?.placement || '',
            finishRound: record?.finishRound || '',
            wins: nonNegativeInt(record?.wins),
            losses: nonNegativeInt(record?.losses),
            qualification: record?.qualification || '',
            lastGame: record?.lastGame || null,
            games: record?.games || [],
        }))
    );
}

function rememberTournamentHistoryExpandedFromDom(list) {
    if (!list) return;

    const expanded =
        new Set(
            state.tournamentHistoryExpandedIds || []
        );

    list.querySelectorAll(
        'details[data-tournament-history-id]'
    ).forEach(details => {
        const id =
            String(
                details.getAttribute(
                    'data-tournament-history-id'
                ) || ''
            );

        if (!id) return;

        if (details.open) expanded.add(id);
        else expanded.delete(id);
    });

    state.tournamentHistoryExpandedIds =
        [...expanded];
}

function restoreTournamentHistoryExpanded(list) {
    if (!list) return;

    const expanded =
        new Set(
            state.tournamentHistoryExpandedIds || []
        );

    list.querySelectorAll(
        'details[data-tournament-history-id]'
    ).forEach(details => {
        const id =
            String(
                details.getAttribute(
                    'data-tournament-history-id'
                ) || ''
            );

        details.open =
            !!id && expanded.has(id);

        details.addEventListener(
            'toggle',
            () => {
                const current =
                    new Set(
                        state.tournamentHistoryExpandedIds || []
                    );

                if (details.open) current.add(id);
                else current.delete(id);

                state.tournamentHistoryExpandedIds =
                    [...current];
            }
        );
    });
}

function renderTournamentHistory(force = false) {
    const list =
        document.getElementById(
            'hibiya-tournament-history-list'
        );

    if (list) {
        rememberTournamentHistoryExpandedFromDom(list);

        const signature =
            tournamentHistoryRenderSignature();

        // v3.5：内容没变时不重建DOM，因此周期刷新不会把details收起。
        if (
            force ||
            list.dataset.historySignature !== signature
        ) {
            list.innerHTML =
                tournamentHistoryListHtml();

            list.dataset.historySignature =
                signature;

            restoreTournamentHistoryExpanded(list);
        }
    }

    const count =
        document.getElementById(
            'hibiya-tournament-history-count'
        );

    if (count) {
        count.textContent =
            `${state.tournamentHistory?.length || 0}项`;
    }
}

function findTournamentHistory(id) {
    return (
        state.tournamentHistory?.find(
            item => item?.id === id
        ) || null
    );
}

async function editTournamentHistory(id) {
    const record =
        findTournamentHistory(id);

    if (!record) {
        notify('找不到这条赛事履历。', 'warning');
        return false;
    }

    const placement =
        window.prompt(
            '最终成绩（例：冠军 / 亚军 / 八强赛止步）',
            record.placement || ''
        );

    if (placement === null) return false;

    const wins =
        window.prompt(
            '总胜场',
            String(
                nonNegativeInt(record.wins)
            )
        );

    if (wins === null) return false;

    const losses =
        window.prompt(
            '总负场',
            String(
                nonNegativeInt(record.losses)
            )
        );

    if (losses === null) return false;

    const opponent =
        window.prompt(
            '最后一场对手',
            record.lastGame?.opponent || ''
        );

    if (opponent === null) return false;

    const score =
        window.prompt(
            '最后一场比分（例：84:55）',
            record.lastGame?.finalScore || ''
        );

    if (score === null) return false;

    record.placement =
        String(placement || '').trim() ||
        record.placement;

    record.wins =
        nonNegativeInt(wins);

    record.losses =
        nonNegativeInt(losses);

    if (record.lastGame) {
        record.lastGame.opponent =
            String(opponent || '').trim();
        record.lastGame.finalScore =
            String(score || '').trim();
    }

    tournamentHistoryUpsert(record);
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTournamentHistory(true);

    notify('赛事履历已修正。', 'success');
    return true;
}

async function addManualTournamentHistory() {
    const season =
        window.prompt(
            '赛季',
            tournamentSeasonLabel()
        );

    if (season === null) return false;

    const competition =
        window.prompt(
            '赛事名称',
            ''
        );

    if (!competition) return false;

    const placement =
        window.prompt(
            '最终成绩（例：冠军 / 亚军 / 八强赛止步）',
            '冠军'
        );

    if (placement === null) return false;

    const wins =
        window.prompt('总胜场', '0');

    if (wins === null) return false;

    const losses =
        window.prompt('总负场', '0');

    if (losses === null) return false;

    const lastOpponent =
        window.prompt(
            '最后一场对手',
            ''
        );

    if (lastOpponent === null) return false;

    const lastScore =
        window.prompt(
            '最后一场比分（例：84:55）',
            ''
        );

    if (lastScore === null) return false;

    const id =
        `manual_tournament_${Date.now()}_` +
        Math.random().toString(36).slice(2, 8);

    const record = {
        id,
        season:
            String(season || '').trim() ||
            tournamentSeasonLabel(),
        competition:
            String(competition || '').trim(),
        placement:
            String(placement || '').trim() ||
            '已结束',
        finishRound:
            String(placement || '').trim() ||
            '已结束',
        wins:
            nonNegativeInt(wins),
        losses:
            nonNegativeInt(losses),
        games: [],
        lastGame: {
            round: '最后一场',
            opponent:
                String(lastOpponent || '').trim(),
            finalScore:
                String(lastScore || '').trim(),
            result:
                nonNegativeInt(losses) > 0
                    ? '负'
                    : '胜',
        },
        qualification: '',
        completed: true,
        manual: true,
    };

    tournamentHistoryUpsert(record);
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTournamentHistory(true);

    notify('赛事履历已补录。', 'success');
    return true;
}

function basketballPerformanceTier(stats = {}) {
    const pts = nonNegativeInt(stats.player_points);
    const reb = nonNegativeInt(stats.player_rebounds);
    const ast = nonNegativeInt(stats.player_assists);
    const stl = nonNegativeInt(stats.player_steals);
    const blk = nonNegativeInt(stats.player_blocks);
    const tov = nonNegativeInt(stats.player_turnovers);

    const doubleDigitCount =
        [pts, reb, ast, stl, blk].filter(value => value >= 10).length;

    const impactScore =
        pts +
        reb * 1.15 +
        ast * 1.55 +
        stl * 2.8 +
        blk * 2.8 -
        tov * 1.15;

    if (pts >= 50 || impactScore >= 82 || doubleDigitCount >= 3) {
        return {
            id: 'historic',
            label: '轰动级',
            summary: '全国高中篮球圈都会明显关注的异常高光表现',
        };
    }

    if (pts >= 40 || impactScore >= 66) {
        return {
            id: 'explosive',
            label: '爆发级',
            summary: '足以在地区乃至全国高中篮球社媒明显出圈的表现',
        };
    }

    if (pts >= 30 || impactScore >= 50 || doubleDigitCount >= 2) {
        return {
            id: 'star',
            label: '明星级',
            summary: '足以成为本轮赛事重点话题和大量比赛剪辑的表现',
        };
    }

    if (pts >= 20 || impactScore >= 34) {
        return {
            id: 'notable',
            label: '亮眼级',
            summary: '会被现场、校内以及高中篮球圈认真讨论的优秀表现',
        };
    }

    return {
        id: 'normal',
        label: '正常级',
        summary: '正常轮换或普通比赛表现，反应存在但不会被夸张炒作',
    };
}

function buildBasketballAtmosphereLines() {
    return [
        '',
        '【真实篮球现场与人物反应规则】',
        '- 篮球比赛不是只有场上十个人。正式比赛必须同时存在合理的现场环境：双方替补席、教练组、记录台、裁判、主队/客队支持者、家长学生、其他球队人员以及与赛事级别匹配的普通观众。',
        '- 观众规模随赛事级别和轮次变化：早期预选不必座无虚席，但不能像空馆训练；越到关键轮次、强队对决和全国舞台，现场密度、噪音、摄影与关注度应明显上升。',
        '- 主队、客队和中立观众的反应必须不同。己方高潮会带来替补席起身、掌声、喊声和看台声浪；对手连续得分会让己方安静、焦躁或催防，同时客队区域明显回应。',
        '- 陈予哲发生真正值得注意的表现时，必须让“场上对手/队友、替补席/教练、观众”至少其中两层产生符合强度的自然反应；重大隔扣、追帽、连续三分、关键抢断、超远命中等不能像普通传球一样无人反应。',
        '- 反应不要机械写成每球全场沸腾。普通回合轻描；关键或罕见事件才放大，且同一波高潮可以持续形成现场情绪，而不是下一回合所有人立刻失忆。',
        '- 教练和队友要根据真实比赛内容调整评价：有人会兴奋、有人会提醒防守或失误、有人观察对位；对手也会开始换防、夹击、身体对抗、避开其协防区域，而不是只口头惊讶。',
        '- 核心女角色若在赛前已经合理来到现场、此前剧情约定观赛，或其日程与关系足以支持她来观赛，可以自然描写她们在看台上的具体反应；不得在比赛中途为了制造反应突然把不在场角色瞬移到场馆。',
        '- 篮球表现可以造成欣赏、震惊、佩服或关注，但不得因为一次高光自动增加恋爱情感数值；感情变化仍服从关系规则。',
        '- 比赛终场必须有即时余波：双方握手/情绪、替补席、教练、观众散场前的讨论，以及与本场实际数据相匹配的队内评价。不能终场哨一响就像什么都没发生。',
    ];
}

function buildBasketballImpactLines() {
    const impact = state.basketballLastGameImpact;
    if (!impact) return [];

    const stats = impact.stats || {};
    const tier = impact.tier || basketballPerformanceTier(stats);

    return [
        '',
        '【最近一场比赛的持续社会余波】',
        `赛事：${impact.competition || '上一场赛事'} · ${impact.round || '上一轮'} vs ${impact.opponent || '对手'}`,
        `结果：日比谷 ${impact.finalScore || '终场'} · ${impact.result === '胜' ? '获胜' : '失利'}`,
        `陈予哲最终数据：${nonNegativeInt(stats.player_points)}分 / ${nonNegativeInt(stats.player_rebounds)}篮板 / ${nonNegativeInt(stats.player_assists)}助攻 / ${nonNegativeInt(stats.player_steals)}抢断 / ${nonNegativeInt(stats.player_blocks)}盖帽 / ${nonNegativeInt(stats.player_turnovers)}失误 / ${nonNegativeInt(stats.player_fouls)}犯规`,
        `表现影响等级：${tier.label}（${tier.summary}）`,
        '- 这是已经发生并会留下现实后果的比赛事实。后续校园、篮球部、社交媒体或下一次训练中，相关人物不能像完全没看过/没听过这场比赛一样失忆。',
        '- 不要每个场景都强行重复上一场数据；只在自然的话题、训练调整、同学讨论、媒体消息、下一场针对性防守或角色互动中让余波继续存在。',
        '- 如果表现只是正常级，不要凭空制造全国热搜和媒体围堵；如果达到亮眼/明星/爆发/轰动级，则必须让外部关注规模逐级增加。',
        '- 社交媒体传播可以包括TikTok、Instagram、X等现实平台上的现场短视频、剪辑、观众投稿、赛事账号转发与评论；传播速度和规模必须匹配表现等级与赛事级别。',
        '- 高水平表现会让后续对手教练、球员和球探更认真准备陈予哲；极高水平表现可自然引出采访、赛事媒体报道、青年队/B.LEAGUE体系/大学与其他篮球相关人士关注。',
        '- 其他高中教练或相关人士的“招揽/询问”必须遵守现实转学、注册和资格规则：可以关注、打听、表达兴趣或通过合理渠道接触，不得一句话就无视制度把陈予哲直接挖走。',
    ];
}

function buildBasketballOutcomeLines() {
    const target = state.basketballOutcomeTarget;

    const lifecycleLines = [
        ...buildBasketballAtmosphereLines(),
        '',
        '【篮球比赛后台规则】',
        '- 比赛是否正在进行，以导演台扩展的权威账本为最高优先级。权威账本active=true时，正文必须把比赛视为已经正式开始。',
        '- 当前节次、比赛剩余时间、双方比分、陈予哲累计数据，都以“当前篮球权威账本”动态注入的实时值为唯一事实。',
        '- 禁止从旧聊天、旧楼层、历史比分、默认值或常识推测当前比分/节次；不得把比赛退回更早节点。',
        '- 比赛进行中，累计比分与PTS/REB/AST/STL/BLK/TOV/PF由导演台单写入账本负责加总；AI只报告本轮新增事件DELTA，不自行重算累计总数。',
        '- 每个篮球事件必须完整识别本轮新增量：球队得分、陈予哲得分/篮板/助攻/抢断/盖帽/失误/犯规，以及合理体能变化。',
        '- 正文默认不要每个回合都播报比分。只有节间、暂停、关键节点、记分牌自然入镜、解说需要或用户明确关注时才写一次具体比分。',
        '- 只要正文写出具体比分，该比分就必须与当前权威账本及本轮新增DELTA一致。禁止输出任何与权威账本不一致的具体比分数字。',
        '- 比赛时钟总体只能向本节结束方向推进；节次只能保持或向后推进，不能倒退。',
        '- 比赛终场后，active=false，result=胜/负，并同步赛事晋级/淘汰状态。',
        '- Zone形态只代表现实竞技中的极致心流，不是超能力，不突破既有身体和技术上限。',
        '- 比赛进行中每次正式回复末尾只输出一次隐藏事件增量：<!--HIBIYA_BBALL_DELTA:{"hibiya_score":0,"opponent_score":0,"player_points":0,"player_rebounds":0,"player_assists":0,"player_steals":0,"player_blocks":0,"player_turnovers":0,"player_fouls":0,"player_stamina_delta":0}-->',
        '- 上述隐藏JSON只记录“本次回复新发生的增量”；未变化字段写0。不得把累计总数写进DELTA。',
        '- 隐藏DELTA属于后台机器数据，正文不得解释、引用或让NPC感知。',
    ];

    if (!target) return lifecycleLines;

    const win = target.result === '胜';

    return [
        ...lifecycleLines,
        '',
        '【强制终场导演目标】',
        `当前目标：本场日比谷最终${win ? '获胜' : '失利'}。`,
        '- 这不是继续逐回合拖延的长期目标；下一次由该按钮触发的生成必须把剩余比赛压缩到正式终场。',
        '- 必须从当前权威节次、时钟、比分和数据出发，保留少量关键回合/转折，但同一回复内必须到达终场。',
        '- 不得重新演绎比赛前段，不得回到更早节次，不得重复当前已经发生过的回合。',
        '- 终场事实若已由导演台提前写入，则正文只能补写从“原当前局面”到该固定终场结果之间的合理过程，不能改写最终比分和赛果。',
        '- 正文不得提到强制结果、按钮、导演台或后台机制。'
    ];
}

// ============================================================
// 持续导演参数
// ============================================================

function readStateFromMetadata() {
    const context = ctx();
    const saved = context?.chatMetadata?.[META_KEY];
    const incoming = (saved && typeof saved === 'object') ? saved : {};

    state = {
        ...DEFAULT_STATE,
        ...incoming,
        relationshipOverrides: {
            ...(DEFAULT_STATE.relationshipOverrides || {}),
            ...(incoming.relationshipOverrides || {}),
        },
        relationshipSnapshots: {
            ...(DEFAULT_STATE.relationshipSnapshots || {}),
            ...(incoming.relationshipSnapshots || {}),
        },
        relationshipHistory: Array.isArray(incoming.relationshipHistory)
            ? incoming.relationshipHistory.slice(-20)
            : [],
        relationshipLastSnapshot: {
            ...(DEFAULT_STATE.relationshipLastSnapshot || {}),
            ...(incoming.relationshipLastSnapshot || {}),
        },
        basketballOutcomeTarget:
            incoming.basketballOutcomeTarget && typeof incoming.basketballOutcomeTarget === 'object'
                ? incoming.basketballOutcomeTarget
                : null,
        basketballStartPending: !!incoming.basketballStartPending,
        basketballEnding: !!incoming.basketballEnding,
        basketballPlayPreset: {
            ...(DEFAULT_STATE.basketballPlayPreset || {}),
            ...(incoming.basketballPlayPreset || {}),
        },
        basketballLedger:
            incoming.basketballLedger && typeof incoming.basketballLedger === 'object'
                ? incoming.basketballLedger
                : null,
        basketballProcessedEvents: Array.isArray(incoming.basketballProcessedEvents)
            ? incoming.basketballProcessedEvents.slice(-80)
            : [],
        tournamentSchedulePreference: {
            ...(DEFAULT_STATE.tournamentSchedulePreference || {}),
            ...(incoming.tournamentSchedulePreference || {}),
        },
        basketballPostgameStatsMode:
            incoming.basketballPostgameStatsMode === '自定义'
                ? '自定义'
                : '自动生成',
        basketballPostgameCustomStats: {
            ...(DEFAULT_STATE.basketballPostgameCustomStats || {}),
            ...(incoming.basketballPostgameCustomStats || {}),
        },
        basketballLastGameImpact:
            incoming.basketballLastGameImpact &&
            typeof incoming.basketballLastGameImpact === 'object'
                ? incoming.basketballLastGameImpact
                : null,

        tournamentHistory:
            Array.isArray(incoming.tournamentHistory)
                ? incoming.tournamentHistory.slice(-80)
                : [],

        tournamentCurrentRun:
            incoming.tournamentCurrentRun &&
            typeof incoming.tournamentCurrentRun === 'object'
                ? incoming.tournamentCurrentRun
                : null,

        tournamentHistoryExpandedIds:
            Array.isArray(incoming.tournamentHistoryExpandedIds)
                ? incoming.tournamentHistoryExpandedIds
                    .map(item => String(item || ''))
                    .filter(Boolean)
                    .slice(-40)
                : [],

        basketballPostgamePreview:
            incoming.basketballPostgamePreview &&
            typeof incoming.basketballPostgamePreview === 'object'
                ? incoming.basketballPostgamePreview
                : null,

        heroinePerspectiveMode:
            ['observe', 'control'].includes(incoming.heroinePerspectiveMode) &&
            HEROINES.includes(String(incoming.heroinePerspectiveCharacter || ''))
                ? incoming.heroinePerspectiveMode
                : 'protagonist',
        heroinePerspectiveCharacter:
            HEROINES.includes(String(incoming.heroinePerspectiveCharacter || ''))
                ? String(incoming.heroinePerspectiveCharacter)
                : '',
        heroinePerspectiveLastFocus:
            typeof incoming.heroinePerspectiveLastFocus === 'string'
                ? incoming.heroinePerspectiveLastFocus.slice(0, 1200)
                : '',
        heroinePerspectiveReturnAnchor:
            incoming.heroinePerspectiveReturnAnchor &&
            typeof incoming.heroinePerspectiveReturnAnchor === 'object'
                ? incoming.heroinePerspectiveReturnAnchor
                : null,

        relationshipAutopilotTargetMode:
            incoming.relationshipAutopilotTargetMode === 'manual'
                ? 'manual'
                : 'auto',
        relationshipAutopilotCharacter:
            HEROINES.includes(String(incoming.relationshipAutopilotCharacter || ''))
                ? String(incoming.relationshipAutopilotCharacter)
                : '藤原千夏',
        relationshipAutopilotPositiveIntensity:
            ['轻微', '明显', '强力'].includes(String(incoming.relationshipAutopilotPositiveIntensity || ''))
                ? String(incoming.relationshipAutopilotPositiveIntensity)
                : '明显',
        relationshipAutopilotNegativeIntensity:
            ['轻微', '明显', '严重'].includes(String(incoming.relationshipAutopilotNegativeIntensity || ''))
                ? String(incoming.relationshipAutopilotNegativeIntensity)
                : '明显',
        relationshipAutopilotPending:
            incoming.relationshipAutopilotPending &&
            typeof incoming.relationshipAutopilotPending === 'object' &&
            HEROINES.includes(String(incoming.relationshipAutopilotPending.target || '')) &&
            Number(incoming.relationshipAutopilotPending.startedAt || 0) > Date.now() - 5 * 60 * 1000
                ? incoming.relationshipAutopilotPending
                : null,
        relationshipAutopilotLastResult:
            incoming.relationshipAutopilotLastResult &&
            typeof incoming.relationshipAutopilotLastResult === 'object'
                ? incoming.relationshipAutopilotLastResult
                : null,

        todoEngineVersion: Math.max(TODO_ENGINE_VERSION, Number(incoming.todoEngineVersion || 0)),
        todoItems: Array.isArray(incoming.todoItems)
            ? incoming.todoItems.slice(-TODO_MAX_ITEMS)
            : [],
        todoProcessedEvents: Array.isArray(incoming.todoProcessedEvents)
            ? incoming.todoProcessedEvents.map(String).slice(-160)
            : [],
        todoMessageSnapshots:
            incoming.todoMessageSnapshots && typeof incoming.todoMessageSnapshots === 'object'
                ? incoming.todoMessageSnapshots
                : {},

        mapDiscoveredLocations: Array.isArray(incoming.mapDiscoveredLocations)
            ? Array.from(new Set(['fujiwara_home', ...incoming.mapDiscoveredLocations.map(String)])).filter(id => MAP_LOCATION_BY_ID.has(id))
            : ['fujiwara_home'],
        mapProcessedDiscoveryEvents: Array.isArray(incoming.mapProcessedDiscoveryEvents)
            ? incoming.mapProcessedDiscoveryEvents.map(String).slice(-60)
            : [],
        mapCurrentLocationId: MAP_LOCATION_BY_ID.has(String(incoming.mapCurrentLocationId || ''))
            ? String(incoming.mapCurrentLocationId)
            : 'fujiwara_home',
        mapPendingTravel: incoming.mapPendingTravel && typeof incoming.mapPendingTravel === 'object'
            ? incoming.mapPendingTravel
            : null,
        mapView: incoming.mapView && typeof incoming.mapView === 'object'
            ? {
                lat: Number(incoming.mapView.lat) || MAP_DEFAULT_VIEW.lat,
                lng: Number(incoming.mapView.lng) || MAP_DEFAULT_VIEW.lng,
                zoom: Math.max(MAP_MIN_ZOOM, Math.min(MAP_MAX_ZOOM, Number(incoming.mapView.zoom) || MAP_DEFAULT_VIEW.zoom)),
              }
            : { ...MAP_DEFAULT_VIEW },
        lastTrustedWorldState:
            incoming.lastTrustedWorldState && typeof incoming.lastTrustedWorldState === 'object'
                ? incoming.lastTrustedWorldState
                : null,
        timelineGuardVersion: Number(incoming.timelineGuardVersion || 0),
        gameStartBaselineVersion: Number(incoming.gameStartBaselineVersion || 0),
        timeEngineEnabled: incoming.timeEngineEnabled !== false,
        timeEngineVersion: Math.max(TIME_ENGINE_VERSION, Number(incoming.timeEngineVersion || 0)),
        timePendingTransaction:
            incoming.timePendingTransaction &&
            typeof incoming.timePendingTransaction === 'object' &&
            Number(incoming.timePendingTransaction.startedAt || 0) > Date.now() - 10 * 60 * 1000
                ? incoming.timePendingTransaction
                : null,
        timeProcessedEvents: Array.isArray(incoming.timeProcessedEvents)
            ? incoming.timeProcessedEvents.map(String).slice(-120)
            : [],
        timeLastResult:
            incoming.timeLastResult && typeof incoming.timeLastResult === 'object'
                ? incoming.timeLastResult
                : null,
        timeCommittedOverride:
            incoming.timeCommittedOverride &&
            typeof incoming.timeCommittedOverride === 'object' &&
            Number(incoming.timeCommittedOverride.committedAt || 0) > Date.now() - 30 * 60 * 1000
                ? incoming.timeCommittedOverride
                : null,
        timeLastCorrection:
            incoming.timeLastCorrection && typeof incoming.timeLastCorrection === 'object'
                ? incoming.timeLastCorrection
                : null,
        timeAnomaly:
            incoming.timeAnomaly && typeof incoming.timeAnomaly === 'object'
                ? incoming.timeAnomaly
                : null,
    };

    // v3.10.16：旧版本默认“有限代行”会向模型注入极短回应倾向。
    // 仅在第一次加载本迁移、且旧聊天仍保存为该历史默认值时，迁移到新的默认“自然代行”。
    // 严格玩家控制与已经主动选择自然代行的聊天不受影响；迁移完成后用户仍可手动切回新版有限代行。
    const incomingAgencyMigrationVersion = Number(incoming.agencyDialogueMigrationVersion || 0);
    if (incomingAgencyMigrationVersion < 1 && incoming.playerAgency === '有限代行') {
        state.playerAgency = '自然代行';
    }
    state.agencyDialogueMigrationVersion = 1;

    if (state.heroinePerspectiveMode === 'protagonist') {
        state.heroinePerspectiveCharacter = '';
    }
}

async function saveStateToMetadata() {
    const context = ctx();
    if (!context) return;

    try {
        if (typeof context.updateChatMetadata === 'function') {
            context.updateChatMetadata({ [META_KEY]: cloneData(state) }, false);
        } else if (context.chatMetadata) {
            context.chatMetadata[META_KEY] = cloneData(state);
        }

        if (typeof context.saveMetadata === 'function') await context.saveMetadata();
        else if (typeof context.saveChat === 'function') await context.saveChat();
    } catch (e) {
        console.warn(`[${EXT}] save metadata failed`, e);
    }
}

function buildCurrentRelationshipSemantics() {
    const stat = getLatestStatData();
    if (!stat) return [];
    const lines=['','【当前关系语义｜来自最新MVU】','关系阶段表示客观关系性质；亲近/信任/恋爱情感表示同一关系内部不同维度的深浅。'];
    for (const name of HEROINES) {
        const rel=stat?.[`${name}关系`]; if(!rel) continue;
        const c=clamp100(rel.closeness??0), t=clamp100(rel.trust??0), r=clamp100(rel.romance??0), stage=rel.relationship_stage??'陌生';
        const p=relationshipSemanticProfile(stage,c,t,r);
        lines.push(
            `${name}：关系阶段=${stage}；亲近=${c}；信任=${t}；恋爱情感=${r}；阶段内强度=${p.intensity}`,
            `- ${p.combination}`,
            `- 亲近维度：${p.closenessText}`,
            `- 信任维度：${p.trustText}`,
            `- 恋爱维度：${p.romanceText}`
        );
    }
    lines.push('','当前关系语义执行规则：',
        '- 不得把数值直接写进正文，也不得提到MVU、控制台、阶段内强度。',
        '- 人物具体说话、害羞、主动方式首先服从人物档案；高恋爱情感不等于所有角色都变傲娇、黏人或直球。',
        '- 客观关系阶段不会仅因单项数值很高而自动升级。',
        '- 同一关系阶段下，数值越高应体现更深的熟悉、信任或恋爱情感；不能只看阶段标签。',
        '- 正常自然剧情避免让恋爱情感长期极端领先亲近和信任，除非有明确剧情原因。');
    return lines;
}

function buildPlayerAgencyLines() {
    const mode = state.playerAgency || '自然代行';

    const sharedDialogueRule = '- 代行强度只决定AI可以替主角推进多少低风险行为，不决定对白长短。普通交流的句长、信息量和语气始终服从陈予哲人物档案、对白条目与当前场景；不得因为“有限代行”把他压成极短回答。';

    const map = {
        '严格玩家控制': [
            '- 主角代行：严格玩家控制。',
            '- 不替陈予哲新增对白、主动动作、主观判断、情绪结论或选择。',
            '- 只有用户已经明确写出的动作可以继续描写其直接物理结果。',
            '- 需要陈予哲作出任何回应或决定时，保留给玩家输入。'
        ],
        '有限代行': [
            '- 主角代行：有限代行。',
            sharedDialogueRule,
            '- 可以代行没有路线成本的普通日常动作和当前对话中的自然回应，例如礼貌说明、感谢、拒绝小帮助、回答事实、接住对方情绪或补充已经确定的非敏感信息。',
            '- 以回应当前互动为主，不主动替陈予哲开启新的私人活动、形成新的未来安排或创造未确定的核心偏好。',
            '- 不得替陈予哲决定恋爱态度、表白/拒绝、关系确认、重大承诺、社团去留、重要冲突立场、关键篮球选择、价值判断或会改变剧情走向的选择。'
        ],
        '自然代行': [
            '- 主角代行：自然代行。',
            sharedDialogueRule,
            '- 可以自然处理低风险日常动作、普通寒暄和完整的普通交流；允许陈予哲依据已经确立的声线主动补充自己的经历、习惯、观察、轻松闲话和低风险追问，让场景像真实聊天一样连续流动。',
            '- 可以依据已经明确形成的行为习惯处理无关紧要的小选择，但不得凭空创造新的核心性格、价值观、敏感隐私或私人喜好。',
            '- 重大剧情决定、恋爱表白/拒绝/确认关系、未来私人邀约的接受/拒绝、重要承诺、社团去留、冲突立场、关键篮球选择等仍必须交给玩家。',
            '- 只要一个选择可能明显改变后续路线，就停止代行并留给玩家。'
        ]
    };

    return map[mode] || map['自然代行'];
}

function buildDensityLines() {
    const dialogue = state.dialogueDensity || '丰满';
    const narration = state.narrationDensity || '标准';

    const dialogueMap = {
        '简洁': [
            '- 对白密度：简洁。角色表达直接，不重复信息；但核心角色不得无缘无故退化成“嗯、啊、知道了”式电报对白。',
        ],
        '标准': [
            '- 对白密度：标准。核心角色使用完整自然的句子，允许正常追问、补充、停顿与回应；不为了字数长篇独白。',
        ],
        '丰满': [
            '- 对白密度：丰满。核心角色和当前场景重要角色应把该说的话说完整，允许连续两三句甚至数句自然展开、补充理由、追问、接梗和表达细节。',
            '- “丰满”增加的是有效交流内容，不是同义反复、解释已经显而易见的信息或突然发表长篇演说。',
            '- 普通路人NPC不会因为对白密度设为丰满就获得更多戏份。'
        ]
    };

    const narrationMap = {
        '简洁': [
            '- 叙事密度：简洁。快速交代必要环境、动作与时间变化，省略无关物件和重复过渡。',
        ],
        '标准': [
            '- 叙事密度：标准。保留足够的场景锚点、动作、表情和环境变化，让读者能清楚想象场面，但不逐帧拆动作。',
        ],
        '细致': [
            '- 叙事密度：细致。可以增加与人物、气氛和场景有关的感官与环境细节。',
            '- 细致不等于逐帧：禁止反复描写脚步、手指、鞋底、门框、精确秒数、半步距离、重复整理头发等没有叙事价值的微动作。',
            '- 细节必须服务人物、氛围、空间理解或剧情信息，不为拉长篇幅而存在。'
        ]
    };

    return [
        ...(dialogueMap[dialogue] || dialogueMap['丰满']),
        ...(narrationMap[narration] || narrationMap['标准']),
    ];
}

function buildNpcSpotlightLines() {
    const mode = state.npcSpotlight || '正常';

    const map = {
        '背景化': [
            '- NPC镜头：背景化。',
            '- 无名或临时NPC主要作为环境存在，用群体概括或一句必要功能性对白处理。',
            '- 不为了衔接剧情给临时NPC起名字、连续追问陈予哲、主动陪聊、解释核心人物、评论恋爱关系或制造支线。',
            '- 已有核心/重要NPC若本来就在当前场景中，仍可正常参与，不受“路人背景化”误伤。'
        ],
        '正常': [
            '- NPC镜头：正常。',
            '- 校园和社会环境可以自然存在同学、老师、店员、部员等，但临时NPC完成当前功能后应自然退回背景。',
            '- 只有真正会持续参与剧情的人物才值得获得姓名、连续对白和独立小行动。',
            '- 不让普通NPC承担新手引导员、固定陪聊、恋爱解说员或主角专属信息员功能。'
        ],
        '活跃': [
            '- NPC镜头：活跃。',
            '- 班级活动、社团、训练、多人聚会等群体场景可以让相关已有角色产生更多彼此交流和真实群体反应。',
            '- “活跃”不等于随机路人抢戏：无关临时NPC仍不得连续围绕陈予哲展开。',
            '- 当前核心人物或当前场景目标仍拥有最高镜头优先级。'
        ]
    };

    return map[mode] || map['正常'];
}

function buildSceneGoalLines() {
    if (!state.sceneActive || !String(state.sceneGoal || '').trim()) {
        return [
            '',
            '【当前持续场景】',
            '无。按照正常世界节奏推进。'
        ];
    }

    const goal = String(state.sceneGoal).trim();

    // v3.7.3：女主幕后镜头是对主角持续场景的“切幕”，不是把主角场景取消。
    // 这样“当前场景导演”与“女主上帝视角”不会互相下达相反命令。
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        const heroine = HEROINES.includes(state.heroinePerspectiveCharacter)
            ? state.heroinePerspectiveCharacter
            : '当前女主';
        return [
            '',
            '【当前持续场景｜主角场景暂挂，女主切幕例外】',
            `主角持续场景目标：${goal}`,
            `- 当前正在观看/控制${heroine}的幕后镜头。允许暂时切离陈予哲镜头，但这不等于陈予哲原场景已经结束、重置或被覆盖。`,
            '- 陈予哲离开镜头前的地点、同行关系、最后动作与已经说完的对白全部保持为既成事实。女主幕后镜头不得偷偷重写主角那一幕。',
            '- 女主镜头优先理解为与主角场景同一时间窗内的并行切幕；除非玩家明确控制女主做了会真实消耗较长时间的行动，否则不要无缘无故让世界时间跨过主角场景很久。',
            '- 返回陈予哲时必须从保存的主角终点继续；若女主控制期间确实发生了会影响全世界的公开事件，只把其真实后果带回，不把女主私密内心泄漏给陈予哲。',
            '- 该持续场景在女主切幕期间保持有效；返回主角后继续执行，除非作者主动结束。',
        ];
    }

    if (state.sceneClosing) {
        return [
            '',
            '【当前持续场景｜正在收束】',
            `场景目标：${goal}`,
            '- 作者已经主动要求结束当前场景。',
            '- 下一次回复必须把当前场景自然推进到一个完整、合理的结束点。',
            '- 先完成眼前必要的对话或动作，再自然收束，不得突然一句“之后他们就离开了”草率截断。',
            '- 收束后只过渡到下一个最自然的时间/地点锚点即可，不要在同一回复里立刻开启一整段新的大型事件。',
            '- 不需要在正文提到“结束场景”“导演目标”或后台指令。'
        ];
    }

    return [
        '',
        '【当前持续场景｜作者持续目标】',
        `场景目标：${goal}`,
        '- 这是跨多轮持续生效的当前场景目标。除非作者主动点击“结束当前场景”，AI不得自行宣布该场景结束，也不得主动时间跳跃到场景结束之后。',
        '- 如果目标场景尚未真正进入，可以用简洁、合理的过渡尽快进入；不要通过新造有姓名的桥接NPC来拖延。',
        '- 场景内部必须正常向前推进：每一轮都应产生新的有效子节点，例如新的话题、回应、行动结果、餐点到达、环境轻微变化、人物关系互动或当前活动的下一步。',
        '- “不能结束场景”绝不等于原地拖延。禁止重复同一个话题、反复写相同动作、无意义沉默、逐帧描写或为了凑字数故意不让事情发生。',
        '- 当前活动的局部步骤可以自然完成，然后进入仍属于同一连续场景的下一小段。例如吃饭场景可以从落座、点餐、上菜、吃饭、聊天自然向前发展，但不得擅自跳到“吃完以后已经回家”。',
        '- 如果话题自然告一段落，当前核心人物可以依据自身性格、共同经历和现场内容自然开启新的合理话题或互动，不需要等待玩家每句话都手动推动。',
        '- 不得为了维持场景而随机制造事故、冲突、巧合或让无关NPC强行插入。',
        '- 当前持续场景的镜头目标优先于一般剧情速度、攻略重点和NPC活跃度；这些参数只能影响场景内部表现，不能把场景提前结束。',
        '- 每轮仍应在一个方便玩家继续行动或回应的位置停下，但“停下”不等于“结束场景”。'
    ];
}

function buildHeroinePerspectiveLines() {
    const mode = state.heroinePerspectiveMode || 'protagonist';
    const name = HEROINES.includes(state.heroinePerspectiveCharacter)
        ? state.heroinePerspectiveCharacter
        : '';

    if (mode === 'protagonist' || !name) {
        const lines = [
            '- 当前视角：陈予哲主角视角。',
            '- 正常遵守陈予哲玩家控制规则；不得因为之前使用过女主视角，就让陈予哲自动知道他未亲眼看到、未被告知的女主私下行为或内心。',
        ];
        if (state.heroinePerspectiveReturnAnchor) {
            const a = state.heroinePerspectiveReturnAnchor;
            lines.push('- 最近刚从女主幕后镜头返回。恢复陈予哲主线时，必须回到进入幕后镜头前保存的主角终点继续，不得把女主私下场景当成陈予哲亲历。');
            if (a.location) lines.push(`- 保存的主角地点：${a.location}。`);
            if (a.excerpt) lines.push(`- 保存的主角正文终点摘录：${compactContinuityExcerpt(a.excerpt, 700)}`);
        }
        return lines;
    }

    const common = [
        `- 当前镜头角色：${name}。一次只能有这一名女主处于视角中心；其他女主仍是独立NPC。`,
        `- 允许直接描写${name}此刻合理所在位置、正在做什么、真实情绪、内心活动、对已经发生事件与陈予哲行为的真实反应、尚未说出口的想法与短期打算。`,
        `- ${name}不需要为了进入镜头而出现在陈予哲身边。必须依据当前日期、时间、课程、社团、家庭、既定约定与最新剧情，为她选择合理位置和行为；禁止瞬移或强造巧合。`,
        `- 可以使用日式轻小说常见的“切幕/场外镜头”：即使陈予哲此刻在别处，也可以自然切到${name}的私人场景。`,
        '- 女主私下内心属于“玩家/作者可见信息”。除非通过正常剧情传播，否则陈予哲与其他NPC不得因此自动获得这些知识。切回主角视角后尤其不得发生知识泄漏。',
        '- 只允许进入当前选中女主的内心；其他角色仍遵守NPC知识边界，不因为上帝视角而同时公开所有人的思想。',
        '- 正文必须写成正常轻小说剧情，不得输出“位置：”“真实内心：”之类后台报表，不得提及上帝视角、控制模式、导演台、按钮或后台规则。',
        '- 保持该角色人物档案、当前关系、真实经历和情绪连续性；不要为了满足观察而凭空制造秘密、恋爱情绪或事件。',
    ];

    if (mode === 'observe') {
        return [
            '- 模式：观察。',
            ...common,
            `- ${name}仍完全按照自己的人格、关系、行程和动机自主行动；玩家只是获得她的幕后镜头和内心可见权，不等于操纵她。`,
            '- 如果本轮没有额外观察重点，就自然延续她当前最值得看的私人状态与行动；可以包含她对陈予哲近期互动的真实消化过程，但不得强行把每个想法都变成恋爱。',
        ];
    }

    return [
        '- 模式：直接控制。',
        ...common,
        `- 玩家临时获得${name}的直接行动控制权。玩家在当前模式下明确写出的${name}动作、对白、去向、主动行为与选择，视为该角色本轮权威意图，模型不得擅自改成相反决定。`,
        `- 对玩家没有指定的细枝末节，可以按${name}既有人格自然补全；但重大主动选择不得替她越过玩家当前指令。`,
        '- 控制权只属于当前选中女主，不扩散到陈予哲、其他女主、老师、家人或其他NPC。',
        '- 陈予哲仍受“主角控制规则”约束。尤其表白/拒绝、关系确认、重大承诺、核心价值判断等陈予哲重大选择不得因为女主控制模式被强行决定；需要时应停在方便玩家切回主角回应的位置。',
        `- 玩家可以命令${name}主动告白、去某地、联系某人、隐藏/表达某种已有情绪或采取某个行动；这是导演层对${name}行动的明确控制，但不能反向篡改其他角色的意志或已经发生的世界事实。`,
    ];
}


// ============================================================
// v3.10.1 私人待办 / 已成立约定账本｜多约定唯一事项版
// ============================================================

function todoId(existingIds = null) {
    const used = existingIds instanceof Set
        ? existingIds
        : new Set((state.todoItems || []).map(item => String(item?.id || item?.todo_id || '')).filter(Boolean));
    let id = '';
    do {
        id = `todo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    } while (used.has(id));
    return id;
}

function todoMarkerId(data = {}) {
    return cleanTodoText(data.todo_id || data.id, 100);
}

function todoComparableText(value) {
    return cleanTodoText(value, 220)
        .toLowerCase()
        .replace(/[\s，。！？、,.!?:：；;（）()\[\]【】“”"'·~\-_/]+/g, '');
}

function todoTitleSimilarity(a, b) {
    const left = todoComparableText(a);
    const right = todoComparableText(b);
    if (!left || !right) return 0;
    if (left === right) return 1;
    const grams = text => {
        if (text.length < 2) return [text];
        const out = [];
        for (let i = 0; i < text.length - 1; i += 1) out.push(text.slice(i, i + 2));
        return out;
    };
    const aCount = new Map();
    const bCount = new Map();
    for (const g of grams(left)) aCount.set(g, (aCount.get(g) || 0) + 1);
    for (const g of grams(right)) bCount.set(g, (bCount.get(g) || 0) + 1);
    let overlap = 0;
    for (const [g, count] of aCount) overlap += Math.min(count, bCount.get(g) || 0);
    const total = [...aCount.values()].reduce((x, y) => x + y, 0) + [...bCount.values()].reduce((x, y) => x + y, 0);
    return total ? (2 * overlap) / total : 0;
}

function todoSameSchedule(a, b) {
    if ((a.date || '') !== (b.date || '')) return false;
    if ((a.time || '') !== (b.time || '')) return false;
    if (!a.time && !b.time) {
        const al = todoComparableText(a.time_label || '');
        const bl = todoComparableText(b.time_label || '');
        if (al || bl) return al === bl;
    }
    return true;
}

function todoLikelyDuplicate(a, b) {
    if ((a.person || '') !== (b.person || '')) return false;
    if (!todoSameSchedule(a, b)) return false;
    const aLoc = todoComparableText(a.location || '');
    const bLoc = todoComparableText(b.location || '');
    if (aLoc && bLoc && aLoc !== bLoc) return false;
    const left = todoComparableText(a.title);
    const right = todoComparableText(b.title);
    if (left === right) return true;
    return todoTitleSimilarity(a.title, b.title) >= 0.88;
}

function cleanTodoText(value, max = 180) {
    return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function normalizeTodoItem(raw = {}) {
    const status = ['pending', 'in_progress', 'completed', 'expired', 'cancelled'].includes(String(raw.status || ''))
        ? String(raw.status)
        : 'pending';
    const precision = ['exact', 'daypart', 'date_only', 'after_event', 'vague'].includes(String(raw.time_precision || raw.precision || ''))
        ? String(raw.time_precision || raw.precision)
        : (raw.time ? 'exact' : raw.date ? 'date_only' : 'vague');
    const duration = Number(raw.duration_minutes ?? raw.durationMinutes ?? 0);
    return {
        id: cleanTodoText(raw.todo_id || raw.id, 100) || todoId(),
        title: cleanTodoText(raw.title, 160),
        person: cleanTodoText(raw.person, 80),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? String(raw.date) : '',
        time: /^\d{2}:\d{2}$/.test(String(raw.time || '')) ? String(raw.time) : '',
        time_precision: precision,
        time_label: cleanTodoText(raw.time_label || raw.timeLabel, 60),
        duration_minutes: Number.isFinite(duration) && duration > 0 ? Math.min(24 * 60, Math.round(duration)) : 0,
        end_date: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.end_date || raw.endDate || '')) ? String(raw.end_date || raw.endDate) : '',
        end_time: /^\d{2}:\d{2}$/.test(String(raw.end_time || raw.endTime || '')) ? String(raw.end_time || raw.endTime) : '',
        location: cleanTodoText(raw.location, 120),
        note: cleanTodoText(raw.note, 240),
        status,
        created_at: cleanTodoText(raw.created_at || raw.createdAt, 40) || new Date().toISOString(),
        updated_at: cleanTodoText(raw.updated_at || raw.updatedAt, 40) || new Date().toISOString(),
        completed_at: cleanTodoText(raw.completed_at || raw.completedAt, 40),
        source: cleanTodoText(raw.source, 80),
        origin_message_index: Number.isFinite(Number(raw.origin_message_index)) ? Number(raw.origin_message_index) : null,
        origin_signature: cleanTodoText(raw.origin_signature, 120),
    };
}

function normalizeTodoState() {
    const rawItems = Array.isArray(state.todoItems) ? state.todoItems : [];
    const usedIds = new Set();
    const normalizedItems = [];
    for (const raw of rawItems) {
        const item = normalizeTodoItem(raw);
        if (!item.title) continue;
        // 旧存档若缺少ID或意外出现重复ID，只修复缺失/重复项；已经唯一的ID永久保持不变。
        if (!item.id || usedIds.has(item.id)) item.id = todoId(usedIds);
        usedIds.add(item.id);
        normalizedItems.push(item);
    }
    state.todoItems = normalizedItems.slice(-TODO_MAX_ITEMS);
    state.todoProcessedEvents = Array.isArray(state.todoProcessedEvents)
        ? state.todoProcessedEvents.map(String).slice(-160)
        : [];
    state.todoMessageSnapshots = state.todoMessageSnapshots && typeof state.todoMessageSnapshots === 'object'
        ? state.todoMessageSnapshots
        : {};
    state.todoEngineVersion = TODO_ENGINE_VERSION;
}

function todoWorldClock() {
    return strictWorldClock(getLatestStatData()?.世界状态 || {});
}

function todoDueClock(item) {
    if (!item?.date || !item?.time) return null;
    return strictWorldClock({ date: item.date, time: item.time });
}

function todoEndClock(item) {
    if (item?.end_date && item?.end_time) return strictWorldClock({ date: item.end_date, time: item.end_time });
    const start = todoDueClock(item);
    if (start && Number(item?.duration_minutes || 0) > 0) return shiftWorldClock(start, Number(item.duration_minutes));
    return null;
}

function todoExpiryClock(item) {
    const explicitEnd = todoEndClock(item);
    if (explicitEnd) return explicitEnd;
    const due = todoDueClock(item);
    if (due) return shiftWorldClock(due, TODO_EXPIRE_GRACE_MINUTES);
    if (item?.date) return strictWorldClock({ date: item.date, time: '23:59' });
    return null;
}

function formatTodoCountdown(minutes) {
    const n = Math.max(0, Math.round(Number(minutes) || 0));
    const d = Math.floor(n / 1440);
    const h = Math.floor((n % 1440) / 60);
    const m = n % 60;
    const parts = [];
    if (d) parts.push(`${d}日`);
    if (h || d) parts.push(`${h}小时`);
    parts.push(`${m}分钟`);
    return parts.join('');
}

function todoScheduleText(item) {
    const date = item.date || '日期未定';
    const time = item.time || item.time_label || (item.time_precision === 'date_only' ? '当日' : '时间未定');
    return `${date} ${time}`.trim();
}

function todoConflictMap(items = null) {
    const active = (items || state.todoItems || []).filter(x => ['pending', 'in_progress'].includes(x.status));
    const map = new Map(active.map(x => [x.id, []]));
    for (let i = 0; i < active.length; i += 1) {
        for (let j = i + 1; j < active.length; j += 1) {
            const a = active[i], b = active[j];
            if (!a.date || !b.date || a.date !== b.date) continue;
            const as = todoDueClock(a), bs = todoDueClock(b);
            let level = '';
            if (as && bs) {
                const ae = todoEndClock(a), be = todoEndClock(b);
                if (as.epochMinutes === bs.epochMinutes) level = 'definite';
                else if (ae && be && as.epochMinutes < be.epochMinutes && bs.epochMinutes < ae.epochMinutes) level = 'definite';
                else if (ae && bs.epochMinutes < ae.epochMinutes && bs.epochMinutes >= as.epochMinutes) level = 'definite';
                else if (be && as.epochMinutes < be.epochMinutes && as.epochMinutes >= bs.epochMinutes) level = 'definite';
                else if (!ae && !be && Math.abs(as.epochMinutes - bs.epochMinutes) < 60) level = 'possible';
                else if ((!ae || !be) && Math.abs(as.epochMinutes - bs.epochMinutes) < 90) level = 'possible';
            } else if (a.time_label && b.time_label && a.time_label === b.time_label) {
                level = 'possible';
            }
            if (!level) continue;
            map.get(a.id)?.push({ id: b.id, title: b.title, level });
            map.get(b.id)?.push({ id: a.id, title: a.title, level });
        }
    }
    return map;
}

async function refreshTodoStatuses({ save = true } = {}) {
    normalizeTodoState();
    const now = todoWorldClock();
    if (!now) return false;
    let changed = false;
    for (const item of state.todoItems) {
        if (item.status !== 'pending') continue;
        const expiry = todoExpiryClock(item);
        if (expiry && now.epochMinutes > expiry.epochMinutes) {
            item.status = 'expired';
            item.updated_at = new Date().toISOString();
            changed = true;
        }
    }
    if (changed && save) await saveStateToMetadata();
    return changed;
}

function findTodoForAction(data = {}) {
    const requestedId = todoMarkerId(data);
    if (requestedId) {
        // 显式todo_id一旦给出，只允许精确命中；ID不存在时绝不降级按人物名猜测。
        return state.todoItems.find(x => x.id === requestedId) || null;
    }

    const title = cleanTodoText(data.title, 160);
    const person = cleanTodoText(data.person, 80);
    if (!title) return null; // person从来不是主键；只有人物名不足以定位事项。

    const titleKey = todoComparableText(title);
    let candidates = state.todoItems.filter(x => ['pending', 'in_progress'].includes(x.status));
    if (person) candidates = candidates.filter(x => x.person === person);

    // 无ID兼容路径只允许“唯一且足够明确”的标题匹配。
    const exact = candidates.filter(x => todoComparableText(x.title) === titleKey);
    if (exact.length === 1) return exact[0];
    if (exact.length > 1) {
        const date = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || '')) ? String(data.date) : '';
        const time = /^\d{2}:\d{2}$/.test(String(data.time || '')) ? String(data.time) : '';
        const narrowed = exact.filter(x => (!date || x.date === date) && (!time || x.time === time));
        return narrowed.length === 1 ? narrowed[0] : null;
    }

    const scored = candidates
        .map(x => ({ item: x, score: todoTitleSimilarity(x.title, title) }))
        .filter(x => x.score >= 0.88)
        .sort((a, b) => b.score - a.score);
    if (scored.length === 1) return scored[0].item;
    if (scored.length > 1 && scored[0].score - scored[1].score >= 0.08) return scored[0].item;
    return null;
}

function upsertTodoFromMarker(data = {}, origin = {}) {
    normalizeTodoState();
    const title = cleanTodoText(data.title, 160);
    if (!title) return false;
    const requestedId = todoMarkerId(data);
    const normalized = normalizeTodoItem({
        ...data,
        id: requestedId || '',
        status: 'pending',
        source: '剧情约定',
        origin_message_index: origin.index,
        origin_signature: origin.signature,
    });

    // add若显式携带已存在todo_id，视作对同一事项的确认/补充，不创建第二条。
    let existing = requestedId ? state.todoItems.find(x => x.id === requestedId) : null;
    if (!existing) {
        existing = state.todoItems.find(x => ['pending', 'in_progress'].includes(x.status) && todoLikelyDuplicate(x, normalized));
    }

    if (existing) {
        const keepStatus = existing.status;
        Object.assign(existing, normalized, {
            id: existing.id,
            status: keepStatus,
            created_at: existing.created_at,
            updated_at: new Date().toISOString(),
        });
    } else {
        // 同一人物、同一天甚至同一时段都允许新增多个事项；只要不是同一约定本身，就保留为独立todo_id。
        if (state.todoItems.some(x => x.id === normalized.id)) normalized.id = todoId(new Set(state.todoItems.map(x => x.id)));
        state.todoItems.push(normalized);
        state.todoItems = state.todoItems.slice(-TODO_MAX_ITEMS);
    }
    return true;
}

function applyTodoMarkerAction(data = {}, origin = {}) {
    const action = String(data.action || '').trim().toLowerCase();
    if (action === 'add') return upsertTodoFromMarker(data, origin);
    const item = findTodoForAction(data);
    if (!item) return false;
    if (action === 'start') item.status = 'in_progress';
    else if (action === 'complete') {
        item.status = 'completed';
        item.completed_at = new Date().toISOString();
    } else if (action === 'cancel') item.status = 'cancelled';
    else if (action === 'expire') item.status = 'expired';
    else if (action === 'reschedule' || action === 'update') {
        const patch = normalizeTodoItem({ ...item, ...data, id: item.id, todo_id: item.id, status: item.status, created_at: item.created_at });
        Object.assign(item, patch, { id: item.id, created_at: item.created_at });
    } else return false;
    item.updated_at = new Date().toISOString();
    return true;
}

function parseTodoMarkers(text) {
    const results = [];
    const regex = /<!--\s*HIBIYA_TODO_RESULT\s*:\s*(\{[\s\S]*?\})\s*-->/gi;
    let match;
    while ((match = regex.exec(String(text || '')))) {
        try {
            const data = JSON.parse(match[1]);
            if (data && typeof data === 'object') results.push({ data, raw: match[0] });
        } catch (error) {
            console.warn(`[${EXT}] todo marker parse failed`, error);
        }
    }
    return results;
}

async function processTodoMarkers() {
    normalizeTodoState();
    const latest = getLatestAssistantNarrativeMessage();
    if (!latest?.text) {
        await refreshTodoStatuses({ save: false });
        return false;
    }
    const markers = parseTodoMarkers(latest.text);
    const messageSignature = basketballLedgerEventSignature(`todo-message:${latest.index}:${latest.text}`);
    const key = String(latest.index);
    const oldSnapshot = state.todoMessageSnapshots[key];

    // Swipe 到同一楼层的另一候选回复时，先恢复该楼层处理前的待办状态，再应用新候选的标记。
    if (oldSnapshot && oldSnapshot.signature && oldSnapshot.signature !== messageSignature && Array.isArray(oldSnapshot.before)) {
        state.todoItems = cloneData(oldSnapshot.before).map(normalizeTodoItem);
        const oldApplied = new Set(Array.isArray(oldSnapshot.appliedSignatures) ? oldSnapshot.appliedSignatures : []);
        state.todoProcessedEvents = (state.todoProcessedEvents || []).filter(sig => !oldApplied.has(sig));
    }

    if (!state.todoMessageSnapshots[key] || state.todoMessageSnapshots[key].signature !== messageSignature) {
        state.todoMessageSnapshots[key] = {
            signature: messageSignature,
            before: cloneData(state.todoItems || []),
            appliedSignatures: [],
        };
    }

    let changed = false;
    const applied = Array.isArray(state.todoMessageSnapshots[key].appliedSignatures)
        ? [...state.todoMessageSnapshots[key].appliedSignatures]
        : [];
    for (const marker of markers) {
        const sig = basketballLedgerEventSignature(`todo:${latest.index}:${marker.raw}`);
        if ((state.todoProcessedEvents || []).includes(sig)) continue;
        if (applyTodoMarkerAction(marker.data, { index: latest.index, signature: messageSignature })) changed = true;
        state.todoProcessedEvents.push(sig);
        applied.push(sig);
    }
    state.todoProcessedEvents = state.todoProcessedEvents.slice(-160);
    state.todoMessageSnapshots[key].appliedSignatures = Array.from(new Set(applied));
    const keys = Object.keys(state.todoMessageSnapshots).sort((a,b) => Number(a) - Number(b));
    while (keys.length > 12) delete state.todoMessageSnapshots[keys.shift()];
    if (await refreshTodoStatuses({ save: false })) changed = true;
    if (changed || markers.length) await saveStateToMetadata();
    return changed;
}

function activeTodoPromptLines() {
    normalizeTodoState();
    const active = state.todoItems.filter(x => ['pending', 'in_progress'].includes(x.status));
    const sorted = active.sort((a, b) => {
        const ac = todoDueClock(a), bc = todoDueClock(b);
        if (ac && bc) return ac.epochMinutes - bc.epochMinutes;
        if (ac) return -1;
        if (bc) return 1;
        return String(a.date || '').localeCompare(String(b.date || ''));
    }).slice(0, TODO_MAX_ACTIVE_PROMPT);
    const list = sorted.length
        ? sorted.map(x => `- [todo_id=${x.id}] ${x.title}${x.person ? `｜人物：${x.person}` : ''}｜约定：${todoScheduleText(x)}${x.location ? `｜地点：${x.location}` : ''}｜状态：${x.status === 'in_progress' ? '进行中' : '待办'}`)
        : ['- 当前没有已成立且仍有效的私人待办。'];
    return [
        '',
        '【私人待办 / 已成立约定账本｜最高连续性约束】',
        ...list,
        '- 待办只记录陈予哲与具体人物已经在正式剧情中明确成立、未来需要履行的私人约定/承诺/协同行动。它不是校历、赛事或大型公共事件日程。',
        '- 禁止把体育大会、合唱祭、星陵祭、正式篮球赛程、考试日期、开学放假等公共日程写入待办；这些继续由世界日程/篮球赛事系统负责。',
        '- “改天一起”“有空再说”、单方面想邀请、女主幕后心里计划、尚未得到陈予哲答复的邀请，都不算已成立待办。只有双方已经明确达成约定才允许add。',
        '- 正文新成立待办时，在回复末尾额外输出一个隐藏标记：<!--HIBIYA_TODO_RESULT:{"action":"add","title":"和藤原千夏去学校参观","person":"藤原千夏","date":"2026-04-09","time":"10:00","time_precision":"exact","time_label":"","duration_minutes":0,"location":"日比谷高校"}-->',
        '- 相对日期（明天/后天/周六）必须依据当前唯一世界时钟换算成真实YYYY-MM-DD；知道具体钟点时写HH:MM。不知道具体钟点不得虚构精确时间，使用time=""并填写time_precision=daypart/date_only/after_event/vague与原始time_label。',
        '- 同一人物可以同时拥有任意数量的独立约定。人物姓名person只是关联信息，绝不是事项主键；不得因为两条待办关联同一个人物就合并、覆盖或批量修改。',
        '- 上方每条有效待办都带永久唯一todo_id。对已有事项执行start/complete/cancel/expire/reschedule/update时，必须优先原样携带该todo_id，例如：<!--HIBIYA_TODO_RESULT:{"action":"complete","todo_id":"todo-..."}-->。',
        '- 如果显式todo_id不存在，禁止退回按人物名猜测另一条待办；没有todo_id时至少提供明确title，且只有唯一无歧义匹配才可更新。绝对禁止仅凭person批量开始、完成、取消或改期。',
        '- 已经存在的同一约定被再次口头确认（如“明天十点别迟到”）不是新待办，不得再次add；若只是确认且没有信息变化，可以不输出待办标记。',
        '- 改期/改地点必须对原事项输出action=reschedule/update并携带原todo_id，保留同一个todo_id；不得把旧事项标成过期后再新建一条。',
        '- 一次回复若同时发生多个待办变化，可以输出多个HIBIYA_TODO_RESULT，每项变化各一个；每个标记只作用于一个todo_id。',
        '- 隐藏待办标记属于导演台机器数据，不是世界内事实；正文和NPC不得提到ID、待办系统、控制台或后台标记。',
        '- 到达待办时间只意味着约定到点，不会自动瞬移、自动召唤人物、自动结束持续场景或自动判定完成。是否赴约与如何行动仍服从玩家控制和正文事实。',
    ];
}

function renderTodoPage() {
    normalizeTodoState();
    const host = document.getElementById('hibiya-todo-list');
    const history = document.getElementById('hibiya-todo-history');
    const count = document.getElementById('hibiya-todo-count');
    const conflictHost = document.getElementById('hibiya-todo-conflicts');
    if (!host && !history) return;
    const now = todoWorldClock();
    const conflictMap = todoConflictMap();
    const active = state.todoItems.filter(x => ['pending', 'in_progress'].includes(x.status)).sort((a,b) => {
        const ac=todoDueClock(a), bc=todoDueClock(b); if(ac&&bc)return ac.epochMinutes-bc.epochMinutes; if(ac)return -1;if(bc)return 1;return 0;
    });
    const archived = state.todoItems.filter(x => ['completed','expired','cancelled'].includes(x.status)).slice().reverse();
    if (count) count.textContent = `${active.length}项`;
    const conflicts = [...conflictMap.entries()].filter(([,arr]) => arr.length);
    if (conflictHost) {
        const definite = conflicts.some(([,arr]) => arr.some(x => x.level === 'definite'));
        conflictHost.innerHTML = conflicts.length
            ? `<div class="hibiya-todo-conflict-alert ${definite ? 'is-definite' : ''}">⚠ ${definite ? '检测到时间冲突' : '检测到可能的时间冲突'} · 请检查相邻约定</div>`
            : '';
    }
    const card = (item, archivedMode=false) => {
        const due = todoDueClock(item);
        let countdown = '';
        if (!archivedMode && now && due) {
            const diff = due.epochMinutes - now.epochMinutes;
            countdown = diff > 0 ? `距离约定还有 ${formatTodoCountdown(diff)}` : diff === 0 ? '约定时间已到' : `已超过约定时间 ${formatTodoCountdown(Math.abs(diff))}`;
        }
        const conflictsFor = conflictMap.get(item.id) || [];
        const conflictBadge = conflictsFor.length ? `<span class="hibiya-todo-warning">! ${conflictsFor.some(x=>x.level==='definite')?'冲突':'可能冲突'}</span>` : '';
        const statusLabel = {pending:'待办',in_progress:'进行中',completed:'已完成',expired:'已过期',cancelled:'已取消'}[item.status] || item.status;
        return `<article class="hibiya-todo-item" data-todo-id="${esc(item.id)}" data-status="${esc(item.status)}">
            <div class="hibiya-todo-item-head"><div><strong>${esc(item.title)}</strong>${item.person?`<span class="hibiya-todo-person">${esc(item.person)}</span>`:''}</div><div><span class="hibiya-todo-status">${esc(statusLabel)}</span>${conflictBadge}</div></div>
            <div class="hibiya-todo-meta"><span>🗓 ${esc(todoScheduleText(item))}</span>${item.location?`<span>📍 ${esc(item.location)}</span>`:''}${item.duration_minutes?`<span>⏱ 约${item.duration_minutes}分钟</span>`:''}</div>
            ${countdown?`<div class="hibiya-todo-countdown">${esc(countdown)}</div>`:''}
            ${item.note?`<div class="hibiya-todo-note">${esc(item.note)}</div>`:''}
            <div class="hibiya-todo-actions">${!archivedMode?`<button type="button" data-todo-start="${esc(item.id)}">开始</button><button type="button" data-todo-complete="${esc(item.id)}">完成</button><button type="button" data-todo-cancel="${esc(item.id)}">取消</button>`:''}<button type="button" data-todo-delete="${esc(item.id)}">删除记录</button></div>
        </article>`;
    };
    if (host) host.innerHTML = active.length ? active.map(x=>card(x,false)).join('') : '<div class="hibiya-todo-empty">当前没有待办约定。</div>';
    if (history) history.innerHTML = archived.length ? archived.map(x=>card(x,true)).join('') : '<div class="hibiya-todo-empty">暂无历史记录。</div>';
}

async function manualAddTodo() {
    const title = cleanTodoText(document.getElementById('hibiya-todo-new-title')?.value, 160);
    if (!title) { notify('请填写待办事项。', 'warning'); return false; }
    const item = normalizeTodoItem({
        title,
        person: document.getElementById('hibiya-todo-new-person')?.value || '',
        date: document.getElementById('hibiya-todo-new-date')?.value || '',
        time: document.getElementById('hibiya-todo-new-time')?.value || '',
        time_precision: document.getElementById('hibiya-todo-new-time')?.value ? 'exact' : (document.getElementById('hibiya-todo-new-date')?.value ? 'date_only' : 'vague'),
        location: document.getElementById('hibiya-todo-new-location')?.value || '',
        duration_minutes: document.getElementById('hibiya-todo-new-duration')?.value || 0,
        source: '导演手动新增',
    });
    state.todoItems.push(item);
    state.todoItems = state.todoItems.slice(-TODO_MAX_ITEMS);
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTodoPage();
    ['hibiya-todo-new-title','hibiya-todo-new-person','hibiya-todo-new-date','hibiya-todo-new-time','hibiya-todo-new-location','hibiya-todo-new-duration'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
    notify('待办事项已添加。', 'success');
    return true;
}

async function updateTodoStatusManual(id, status) {
    const item = (state.todoItems || []).find(x => x.id === id);
    if (!item) return false;
    item.status = status;
    item.updated_at = new Date().toISOString();
    if (status === 'completed') item.completed_at = new Date().toISOString();
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTodoPage();
    return true;
}

async function deleteTodoManual(id) {
    const before = (state.todoItems || []).length;
    state.todoItems = (state.todoItems || []).filter(x => x.id !== id);
    if (state.todoItems.length === before) return false;
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderTodoPage();
    return true;
}

function inferredFastForwardClock(label) {
    const now = todoWorldClock();
    if (!now) return null;
    const currentMinutes = Number(now.time.slice(0,2))*60 + Number(now.time.slice(3,5));
    if (label === '下一节课') return shiftWorldClock(now, 55);
    if (label === '午休') {
        const target = 12*60+10; return target > currentMinutes ? shiftWorldClock(now, target-currentMinutes) : shiftWorldClock(now, 24*60-currentMinutes+target);
    }
    if (label === '放学') {
        const target = 15*60+30; return target > currentMinutes ? shiftWorldClock(now, target-currentMinutes) : shiftWorldClock(now, 24*60-currentMinutes+target);
    }
    if (label === '晚上') {
        const target = 19*60; return target > currentMinutes ? shiftWorldClock(now, target-currentMinutes) : shiftWorldClock(now, 24*60-currentMinutes+target);
    }
    if (label === '第二天早晨') return shiftWorldClock(now, 24*60-currentMinutes+7*60+30);
    return null;
}

function todosCrossedByFastForward(targetClock) {
    const now = todoWorldClock();
    const target = strictWorldClock(targetClock || {});
    if (!now || !target || target.epochMinutes <= now.epochMinutes) return [];
    return (state.todoItems || []).filter(item => item.status === 'pending').filter(item => {
        const due = todoDueClock(item);
        return due && due.epochMinutes > now.epochMinutes && due.epochMinutes <= target.epochMinutes;
    });
}

function confirmTodoFastForward(targetClock, label = '') {
    const crossed = todosCrossedByFastForward(targetClock);
    if (!crossed.length) return true;
    const lines = crossed.slice(0,6).map(x => `• ${todoScheduleText(x)}｜${x.title}`).join('\n');
    const more = crossed.length > 6 ? `\n另有${crossed.length-6}项` : '';
    return window.confirm(`⚠ 这次时间快进将跨过 ${crossed.length} 个未处理待办：\n\n${lines}${more}\n\n继续后，若正文没有实际履行这些约定，它们之后可能显示为已过期。仍然继续吗？`);
}

function buildPersistentPrompt() {
    const routeText = state.route === '自动'
        ? '自动：不指定主攻略角色'
        : `${state.route}（攻略倾向：${state.routeStrength}）`;

    const lockedEntries = Object.entries(state.relationshipOverrides || {});
    const lockLines = lockedEntries.length
        ? [
            '',
            '【手动关系锁定｜作者强制】',
            ...lockedEntries.map(([name, rel]) =>
                `${name}：锁定为 亲近=${rel.closeness} / 信任=${rel.trust} / 恋爱情感=${rel.romance} / 关系阶段=${rel.stage}`
            ),
            '- 以上角色处于手动锁定状态。锁定解除前，不得擅自把这些关系值或客观阶段当作已自然改变。'
        ]
        : [];

    return [
        '【导演控制参数｜后台指令】',
        `剧情推进速度：${state.pacing}`,
        `主角代行强度：${state.playerAgency}`,
        `对白密度：${state.dialogueDensity}`,
        `叙事密度：${state.narrationDensity}`,
        `NPC镜头强度：${state.npcSpotlight}`,
        `当前攻略重点：${routeText}`,
        `当前剧情侧重：${state.storyFocus}`,
        ...buildTimeEnginePromptLines(),
        ...activeTodoPromptLines(),
        '',
        '【世界时间硬起点】',
        `- 本游戏时间轴下限固定为：${GAME_START_WORLD.date} ${GAME_START_WORLD.weekday} ${GAME_START_WORLD.time}（东京时间）。`,
        '- 该信息只用于日期/季节/赛事时间轴，不是当前场景提示。故事一旦开始推进，任何后续生成都不得把时间倒回起点。',
        '- 开场地点与开场场景只由新游戏初始化时写入MVU一次；持续提示中不重复注入开场地点，避免模型把“游戏起点”误当成“当前地点”。',
        '',
        '【普通剧情连续性｜禁止倒带】',
        '- 普通生成必须直接读取聊天记录中最新一条真实可见正文，从它最后已经发生的动作、位置、人物在场状态和对话之后继续。',
        '- 聊天记录中的最新正文事实高于可能延迟一轮的MVU location/current_scene摘要。若两者冲突，先继续最新正文，再由后续变量更新向正文事实同步。',
        '- 不得为了“重新交代场景”而把人物退回门口、玄关、楼下、上一个房间或上一段对话开始处；不得复演刚刚已经完成的进门、上楼、放行李、告别、移动或问答。',
        '- 持续提示不复制上一条助手正文文本。上一条正文已经存在于聊天历史中，必须以原始聊天历史为唯一连续性来源，避免自动续写时读取到旧副本而倒带。',
        '',
        '【current_scene实时活动标签｜禁止陈旧】',
        '- 世界状态.location回答“陈予哲在哪里”；世界状态.current_scene只回答“陈予哲此刻主要在做什么”。current_scene不是历史摘要、不是上一项任务记录，也不是进入该地点时的初始动作。',
        '- 每轮结束都必须重新检查current_scene。只要主要活动已经变化，即使地点完全没变，也要立即更新。',
        '- 典型例：原来“搬入藤原家，整理房间”，整理结束后开始持续与藤原千夏聊天，应立即改为“与藤原千夏交谈”；不得因为仍在同一间客房而继续挂“整理房间”。',
        '- 如果对话结束、角色离开而陈予哲重新拥有自由行动权，应改成符合此刻事实的短标签，如“客房内自由行动/独处”，不得继续保留已经完成的聊天或整理动作。',
        '- 标签保持短、实时、可被下一轮直接使用；禁止把一整段剧情总结塞进current_scene。',
        '',
        '【生活作息与疲劳连续性｜轻量规则】',
        '- 世界时间跨过深夜或进入第二天，不等于陈予哲自动睡过觉。只有正文明确发生了睡眠、午睡或有效休息，才能据此恢复疲劳。',
        '- 如果陈予哲明确选择熬夜、通宵或持续活动到很晚，第二天必须保留合理后果；直接沿用现有“陈予哲当前状态.fatigue / physical_condition”表达，不新增睡眠值、体力条或复杂数值系统。',
        '- 睡眠不足的影响按程度自然体现，可包括困倦、注意力下降、反应变慢、训练恢复变差、情绪耐受降低等；不得机械地每轮重复，也不得夸张成必然生病或完全无法行动。',
        '- 恢复取决于后来实际发生的睡眠与休息。短暂补觉可以缓解，但严重通宵后的疲劳不应在几分钟休息后瞬间归零。',
        '- 若玩家明确让陈予哲继续熬夜或处理事情，AI不得为了“作息正常”擅自让他睡着；若玩家没有特别指定，而剧情自然跨过普通夜间，则可按人物现实生活合理处理休息。',
        '',
        '【东京地图地点发现记录】',
        `- 当前地图已记录的私人地点ID：${(state.mapDiscoveredLocations || []).join(', ') || '无'}。公共地点不需要解锁。`,
        '- 五位核心女主的私人住宅只有在陈予哲“明确获得具体地址/定位”或“亲自抵达该住宅门前/被本人带到家”时才允许解锁。仅知道某区、某站附近、提到“我家”、讨论家庭条件，都不算获得具体住宅位置。',
        '- 一旦满足解锁条件，在该次正式回复末尾额外输出一个HTML隐藏标记；正文不得解释、展示或提及这个后台标记。',
        '- 标记格式：<!--HIBIYA_MAP_DISCOVER:{"location_id":"地点ID"}-->',
        '- 私人住宅ID映射：白石澪家=shiraishi_mio_home；橘葵家=tachibana_aoi_home；三浦夏帆家=miura_kaho_home；御影玲奈家=mikage_reina_home。藤原千夏家开局已知，无需重复记录。',
        '- 不得因为攻略需要、好感度变高或模糊推断而提前输出标记；同一地点已经解锁后无需反复输出。',
        '- 地图只记录“陈予哲知道地点在哪里”。知道私人住宅地址不等于可以随意进入，是否能入内仍由当前邀请、家庭规则、时间与现场剧情决定。',
        '',
        '【主角控制规则】',
        ...buildPlayerAgencyLines(),
        '',
        '【女主上帝视角 / 单角色控制】',
        ...buildHeroinePerspectiveLines(),
        '',
        '【关系自动驾驶兼容规则】',
        '- “自动攻略 / 自动降值 / 当前自动识别目标 / 手动目标 / 攻略强度 / 降值强度”全部是导演层单次辅助状态，不是世界内事实，NPC不得知道。',
        '- 关系自动驾驶不会直接修改任何关系变量；只有目标角色真正接收到的陈予哲实际行为、目标角色实际反应与由此产生的世界事实，才允许MVU按原规则分别结算亲近、信任、恋爱情感和关系阶段。请求强度只约束应生成的行为，实际数值幅度必须由正文实际行为强度决定。',
        '- 自动驾驶按钮属于玩家对陈予哲“仅一个行为单元”的临时代理授权；该轮结束后立即恢复当前主角控制强度，不形成持续AI接管。',
        '- 自动驾驶不得利用女主上帝视角私密信息。目标识别与行为选择只允许使用陈予哲主线当前已知事实。',
        '',
        '【关系数值自然结算｜轻松动漫恋爱模式】',
        '- 本作优先保证动漫恋爱游戏的正反馈。只要一轮互动确实比之前增加了熟悉、舒服、依赖或特殊在意，就应给出对应的小幅数值反馈；不要把“没有重大事件”当成判0理由。0变化主要留给真正中性、程序性、重复且没有新关系内容的片段。',
        '- 亲近度：一段有来有回、双方明显愿意继续的愉快聊天，女主主动接话、笑、留下、多问一句、分享偏好或共同完成一个小活动，通常可+1～2。专门陪伴、主动找陈予哲、明显延长私人相处、分享较私人内容或形成有记忆点的小事件，通常可+2～3；有分量的私人共同经历可到+3～4。',
        '- 信任度：普通校园日常也可以积累。女主愿意接受他的帮助/建议、主动问他的意见、把日常小事交给他、请他帮忙、在他面前明显放松或开始依赖，都可以+1；主动倾诉私人烦恼、明确托付、明显安心/相信他可+1～2；重要守信、保护隐私、关键支持可+2～3。',
        '- 恋爱情感：不要求先成为很熟的朋友。只要明显是因为陈予哲本人而脸红/耳红、声音变了、卡住、躲视线、慌乱找补、反复注意他、很在意他的评价、主动想多待一会儿、主动寻找他、区别于其他男生的特殊关注，就通常可+1～2。多项少女式特殊反应、明确心动、吃醋、主动制造二人时间等通常可+2；强烈且持续的恋爱节点可+2～3。',
        '- 同一轮如果事实分别成立，可以自然同时小幅涨两项。例如愉快私人聊天且女主明显害羞，可以亲近+1～2且恋爱+1；主动倾诉并依赖，可以亲近+1且信任+1～2。不要为了“慢热”强行只允许一项变化。',
        '- “脸红”仍须与陈予哲有关。运动、天气、普通社死或全班起哄导致的脸红不算；但只要上下文明确指向他的靠近、夸奖、调侃、专门关注或两人张力，就应作为有效恋爱证据。',
        '- 真正不加分：纯程序性问答、只打招呼、只同场没有交流、重复无新内容的寒暄、陈予哲单方面表现而女主完全没有个人关系反应。关系阶段仍按实际关系事实推进，不因单轮加分自动越级。',
        '',
        '【对白与叙事密度规则】',
        ...buildDensityLines(),
        '',
        '【NPC镜头规则】',
        ...buildNpcSpotlightLines(),
        '',
        '【剧情推进速度】',
        '- “慢速”：保留更多连续日常、完整核心人物交流和细小关系变化；不代表逐帧慢动作。',
        '- “标准”：普通校园节奏；可以压缩已经由玩家选择执行的无事细节，但遇到新的可决策时间段必须停下。',
        '- “快速”：主要压缩文字篇幅与已经选定的课堂、通勤、重复训练等过程；不得把“主角还有空闲时间”擅自解释为“主角选择等待到下一场景”。',
        '- “极速”：只有玩家明确要求快进/等待到某时刻，或已经明确选择一个客观会持续较久且中途无需新决策的行动时，才允许大跨度概述；不得自行跳过半天、数小时或数天的玩家可支配时间。',
        '- 无论速度为何，NPC独处镜头都没有权限单独推进全局数小时；主角仍有可支配时间时必须把控制权还给玩家。',
        '- 若存在“当前持续场景”，剧情速度不得把该场景提前跳过或结束，只影响该场景内部的叙事节奏。',
        '',
        '【其他持续导演规则】',
        '- 所有持续参数只影响“接下来怎么发展”，不能回滚最近正文已经发生的离场、告别、移动、时间地点变化或行动结果。角色刚刚离开后，不能因为攻略重点/NPC活跃度又无过渡出现在原地。',
        '- 攻略重点只调整合理互动机会优先级，不直接增加好感、不瞬移、不强制吃醋。',
        '- “自然”：本来合理时增加机会；“倾向”：明显优先；“主线”：近期重要私人场景优先围绕该角色，但仍尊重世界逻辑和NPC独立性。',
        '- 剧情侧重改变场景选择和篇幅重心，不修改世界事实。',
        '- 这些都是作者层参数，正文不得提及控制台、导演参数、攻略线、数值或后台机制；NPC不知道这些参数。',
        ...buildSceneGoalLines(),
        ...buildBasketballOutcomeLines(),
        ...buildBasketballLedgerAuthorityLines(),
        ...buildBasketballImpactLines(),
        ...tournamentHistoryPromptLines(),
        ...buildCurrentRelationshipSemantics(),
        ...lockLines
    ].join('\n');
}

async function applyPersistentPrompt() {
    const context = ctx();
    if (!context?.setExtensionPrompt) return false;

    try {
        await context.setExtensionPrompt(PROMPT_PERSIST, buildPersistentPrompt(), 1, 1, false, 0);
        return true;
    } catch (e) {
        console.warn(`[${EXT}] persistent prompt failed`, e);
        return false;
    }
}

// ============================================================
// 一次性导演命令
// ============================================================

function compactContinuityExcerpt(text, maxLength = 1800) {
    const cleaned = String(text || '')
        .replace(/<!--HIBIYA_[\s\S]*?-->/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    if (!cleaned) return '';
    if (cleaned.length <= maxLength) return cleaned;
    return `…${cleaned.slice(-maxLength)}`;
}

function buildLiveNarrativeContinuityLines() {
    const messages = getRecentNarrativeMessages(6);
    const latestAssistant = [...messages].reverse().find(item => !item.isUser && item.text);
    const excerpt = compactContinuityExcerpt(latestAssistant?.text || '', 900);

    if (!excerpt) {
        return [
            '',
            '【最近正文连续性】',
            '- 没有可用的最近助手正文摘录。仍必须以聊天记录中最新已经发生的动作、移动、人物在场状态为准，禁止倒带。'
        ];
    }

    return [
        '',
        '【最近正文终点｜普通生成也必须遵守】',
        '- 下方摘录只是“上一段已经发生到哪里”的连续性锚点，不得复读、重演或从更早位置重新开始。',
        '- 如果MVU的location/current_scene因为变量更新延迟与这段最新正文冲突，以最新正文已经明确发生的移动和人物位置为准；MVU稍后应向正文事实同步，而不是反过来把正文倒回去。',
        excerpt,
        '- 下一段只能从上述正文终点之后继续。'
    ];
}

function captureCurrentProtagonistAnchor() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};
    const messages = getRecentNarrativeMessages(8);
    const latestAny = [...messages].reverse().find(item => item.text);
    const excerpt = compactContinuityExcerpt(latestAny?.text || '', 1800);
    const sceneCharacters = findCurrentSceneCharacters().map(person => person.name).filter(Boolean);

    return {
        date: String(world?.date || ''),
        weekday: String(world?.weekday || ''),
        time: String(world?.time || ''),
        location: String(world?.location || ''),
        currentScene: String(world?.current_scene || ''),
        sceneCharacters,
        excerpt,
        latestTurnRole: latestAny ? (latestAny.isUser ? 'user' : 'assistant') : '',
        capturedAt: Date.now(),
    };
}

function getDirectorContinuityAnchor() {
    // 从女主幕后视角返回主角后的第一轮，必须以进入幕后镜头前保存的主角终点为准，
    // 不能把女主私下场景误当成陈予哲上一幕。
    if (state.heroinePerspectiveReturnAnchor && typeof state.heroinePerspectiveReturnAnchor === 'object') {
        return state.heroinePerspectiveReturnAnchor;
    }
    return captureCurrentProtagonistAnchor();
}

function buildDirectorContinuityLockLines() {
    const anchor = getDirectorContinuityAnchor() || {};
    const bits = [];
    const dateTime = [anchor.date, anchor.weekday, anchor.time].filter(Boolean).join(' ');
    if (dateTime) bits.push(`主角时间锚点：${dateTime}`);
    if (anchor.location) bits.push(`主角地点锚点：${anchor.location}`);
    if (anchor.currentScene) bits.push(`MVU主线场景锚点：${anchor.currentScene}`);
    if (Array.isArray(anchor.sceneCharacters) && anchor.sceneCharacters.length) {
        bits.push(`主线当前在场人物（仅作辅助，正文结尾优先）：${anchor.sceneCharacters.join('、')}`);
    }

    const lines = [
        '【上一幕终点锁｜导演功能共同最高优先级】',
        '- 聊天中最新一条可见叙事消息才是当前终点：如果最新一条是玩家消息，它代表玩家刚刚实际输入的动作、对白或意图，优先级高于更早的AI正文；绝对不能跳过这条玩家消息，退回上一条AI结尾继续。',
        '- 最近已经发生并被玩家看见的AI正文属于既成事实；玩家随后新输入的消息则是在这些事实之后发生的最新行动。导演按钮必须同时尊重两者，并从“当前聊天最末端”向前推进。',
        '- 如果导演按钮是在一条AI正文之后触发，本轮属于续写该AI正文；如果是在一条玩家消息之后触发，本轮必须直接承接并回应这条玩家消息。两种情况下都禁止倒带到更早的回合。',
        '- 尤其禁止：把刚刚已经离场的人重新当作仍站在原地；把已经分开的两人无过渡地重新放在一起；重复刚完成的初遇/告别/对话；撤销已经完成的移动；让时间地点倒退；无视刚刚已经发生的行为结果。',
        '- 如果新导演目标需要再次接触一个刚刚离场的人，必须在正文中明确通过“当场追上 / 已有联系方式联系 / 之后主动去找 / 明确时间推进后的再次相遇”等向前发展的路径重新建立接触。不得静默把角色复位。',
        '- 若MVU摘要与最近正文结尾在人物是否仍在场、最后动作等细节上暂时不同步，以最近已生成正文的明确终点事实优先；MVU仍负责客观日期、长期状态与数值。',
        '- 时间/日期锚点属于后台连续性信息，不是要求模型在正文结尾再次播报的内容；禁止为了“确认连续性”重复输出日期、下午/晚上、距离开学/晚饭/约定还有多久等状态句。',
        '- 新导演目标的优先级低于既成事实连续性。无法同时满足时，宁可降低、延后或判定本次导演目标暂不可执行，也不能篡改上一幕。',
        ...bits.map(item => `- ${item}`),
    ];

    if (anchor.excerpt) {
        const isUserAnchor = anchor.latestTurnRole === 'user';
        lines.push(isUserAnchor
            ? '【最新玩家输入｜当前最高优先级行动锚点】'
            : '【最近主角正文终点摘录｜只用于连续性，不得复读】');
        lines.push(anchor.excerpt);
        lines.push(isUserAnchor
            ? '- 必须先承接并完成上述玩家输入所指向的当前互动；不得退回上一条AI正文的结尾重新判断“人物已经离场/场景已经结束”。'
            : '- 从上述摘录“之后”继续；不要重演摘录本身。');
    }

    return lines;
}

function directorOneShotConflictReason({ source = 'generic' } = {}) {
    if (oneShotArmed) return '上一项一次性导演命令仍在等待生成/清理，不能覆盖。';
    if (state.relationshipAutopilotPending && source !== 'relationshipAutopilot') {
        return '关系自动驾驶正在等待本次有效行为结算，请先让它完成或清除。';
    }
    if (state.sceneClosing && source !== 'sceneClose') {
        return '当前持续场景正在等待收束，先完成这一轮收束后再运行其他一次性导演功能。';
    }
    return '';
}

function blockIfPersistentSceneWouldBeAbandoned(targetName = '') {
    if (!state.sceneActive || state.sceneClosing) return false;
    if (!targetName) return true;
    const inScene = findCurrentSceneCharacters().some(person => person.name === targetName);
    return !inScene;
}

function wrapOneShot(instruction) {
    return [
        ...buildDirectorContinuityLockLines(),
        '',
        '【导演功能冲突优先级】',
        '1. 已发生正文 / 时间地点 / 人物离场与行动结果（最高）',
        '2. 当前持续场景与主角知识边界 / 玩家控制权',
        '3. 本次一次性导演目标',
        '4. 剧情速度、攻略侧重、NPC活跃度与文风参数',
        '- 下层目标不得通过覆盖上层事实来完成。',
        '',
        '【一次性导演指令｜仅本轮有效】',
        instruction.trim(),
        '',
        '硬规则：',
        '- 这是作者层命令，正文不得提到控制台或导演指令。',
        '- 遵守既有时间、地点、课表、人物行程、关系与知识边界。',
        '- “强制”只代表尽快向前建立目标事件，不代表允许改写上一幕。刚离场的人必须重新接触，不能原地复位。',
        '- 自然相遇不得瞬移；强制互动可压缩无重要内容的中间过程，但所有转场都必须发生在上一幕终点之后。',
        '- 一次性人物互动指令的目标角色必须成为本轮主要镜头中心。',
        '- 不得为了把目标角色带入场景而临时创造有姓名、有连续对白或有明显性格戏份的“桥接NPC”。',
        '- 过渡需要旁人时，优先用“几个同学”“一名店员”“旁边的部员”等群体或无名背景概括，一两句带过。',
        '- 不得让无关NPC抢先展开长对话、连续抛话题、解释目标角色、评论攻略对象或延迟目标角色登场。',
        '- 如果是强制人物互动，目标角色应在本轮开头很快进入镜头；无意义的课堂、走路、买东西、路人交流直接压缩。',
        '- 如果目标角色已经在场，则立即把叙事焦点收束到目标角色与陈予哲，不再扩展旁支NPC。',
        '- 既有重要NPC只有在当前场景本来就有现实理由参与时才能保留镜头；否则压到背景层。',
        '- 不得抹掉已经确定的重要事件。',
        '- 完成本轮后恢复普通演绎。',
    ].join('\n');
}

function renderArmedState() {
    const el = document.getElementById('hibiya-one-shot-state');
    if (!el) return;
    el.textContent = oneShotArmed ? '一次性命令：已装载' : '一次性命令：无';
    el.classList.toggle('is-armed', oneShotArmed);
}

async function clearOneShotPrompt() {
    const context = ctx();
    if (context?.setExtensionPrompt) {
        try { await context.setExtensionPrompt(PROMPT_ONCE, '', 1, 0, false, 0); }
        catch (e) { console.warn(`[${EXT}] clear one-shot failed`, e); }
    }

    oneShotArmed = false;
    activeOneShotInstruction = '';
    if (oneShotClearTimer) {
        clearTimeout(oneShotClearTimer);
        oneShotClearTimer = null;
    }
    renderArmedState();
}

async function armOneShot(instruction) {
    const context = ctx();

    if (!instruction?.trim()) {
        notify('导演命令是空的。', 'warning');
        return false;
    }

    if (!context?.setExtensionPrompt) {
        notify('当前前端没有暴露 setExtensionPrompt。', 'error');
        return false;
    }

    try {
        await context.setExtensionPrompt(PROMPT_ONCE, wrapOneShot(instruction), 1, 0, false, 0);
        activeOneShotInstruction = String(instruction || '').trim();
        oneShotArmed = true;
        renderArmedState();
        return true;
    } catch (e) {
        notify(`导演命令注入失败：${e?.message ?? e}`, 'error');
        return false;
    }
}

function getLatestVisibleNarrativeTurn() {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];

    for (let i = chat.length - 1; i >= 0; i -= 1) {
        const message = chat[i];
        if (!message || message.is_system) continue;

        const text = stripNonNarrativeStatusText(getChatMessageText(message));
        if (!text) continue;

        return {
            index: i,
            isUser: !!message.is_user,
            text,
        };
    }

    return null;
}

function buildDirectorLoudContinuationPrompt(latestTurn) {
    const narrative = String(latestTurn?.text || '').trim();
    const tail = narrative.length > 1400 ? narrative.slice(-1400) : narrative;
    const goal = String(activeOneShotInstruction || '').trim();

    return [
        '【日比谷导演续演桥接｜只写新的后续正文】',
        '这是一次新的助手回复，不是 Continue prefill，也不是重写上一条助手回复。',
        '上一条AI正文已经完整发生并保存在聊天历史中。你只能写它之后发生的新内容。',
        '严禁从上一条正文开头重新演；严禁复述已经完成的对白、动作、人物第一次反应、进门、站位或关系行为。',
        '如果脑中准备出现与上一幕相同的开头句，直接跳过那些句子，从真正的新动作/新对白开始。',
        '',
        '【上一幕已发生内容的末尾锚点】',
        tail || '（无可用锚点；仍须依据聊天历史向后写）',
        '【锚点结束】',
        '',
        goal ? '【本轮一次性导演目标】' : '',
        goal,
        '',
        '输出要求：只输出新的沉浸式正文以及原系统/MVU本来要求的隐藏机器标记；不要解释本指令。',
        '第一句必须发生在上述锚点最后一个动作或对白之后。',
    ].filter(Boolean).join('\n');
}

function stripRepeatedDirectorEcho(generated, previousNarrative) {
    let text = String(generated || '').trimStart();
    const prev = String(previousNarrative || '').trim();
    if (!text || !prev) return text;

    // 最常见故障：模型把上一条完整正文从头重吐一遍。
    if (text.startsWith(prev)) {
        text = text.slice(prev.length).trimStart();
    }

    // 次常见故障：只重吐上一幕尾部。尾锚点取较长区间，避免误删正常重复词句。
    if (text) {
        const tailLen = Math.min(1000, prev.length);
        const tail = prev.slice(-tailLen).trim();
        if (tail.length >= 240 && text.startsWith(tail)) {
            text = text.slice(tail.length).trimStart();
        }
    }

    return text;
}

async function generateDirectorContinuationAsNewMessage(latestTurn) {
    const context = ctx();
    if (typeof context?.generateQuietPrompt !== 'function' || typeof context?.saveReply !== 'function') {
        return false;
    }

    const prompt = buildDirectorLoudContinuationPrompt(latestTurn);
    directorLoudGenerationActive = true;

    try {
        let result = await context.generateQuietPrompt({
            quietPrompt: prompt,
            quietToLoud: true,
            skipWIAN: false,
            removeReasoning: true,
            trimToSentence: false,
        });

        result = stripRepeatedDirectorEcho(String(result || ''), latestTurn?.text || '');
        if (!String(result || '').trim()) {
            console.warn(`[${EXT}] director loud continuation returned only duplicated/empty text`);
            return false;
        }

        await context.saveReply({ type: 'normal', getMessage: String(result).trim() });
        if (typeof context.saveChat === 'function') {
            try { await context.saveChat(); } catch (e) { console.warn(`[${EXT}] saveChat after director loud generation failed`, e); }
        }
        return true;
    } catch (e) {
        console.warn(`[${EXT}] quiet-to-loud director generation failed`, e);
        return false;
    } finally {
        directorLoudGenerationActive = false;
    }
}

async function triggerGenerationRobust(options = {}) {
    const context = ctx();
    const requestedMode = String(options?.mode || 'auto');
    const latestTurn = getLatestVisibleNarrativeTurn();

    const needsNewAssistantContinuation = requestedMode === 'continue' || (
        requestedMode !== 'normal' &&
        latestTurn &&
        !latestTurn.isUser
    );

    // v3.10.19：AI正文后不再使用 Generate('continue') 作为主入口。
    // 某些模型/中转无法可靠遵守 assistant prefill，会返回“完整助手回复”，
    // SillyTavern 又会把它 append 到旧消息，最终造成整段正文重复。
    // 改为 quiet-to-loud：基于当前完整聊天历史生成“下一段新正文”，
    // 再用 saveReply(normal) 写成一条新的助手消息，从结构上杜绝旧正文被 append 两遍。
    if (needsNewAssistantContinuation && latestTurn && !latestTurn.isUser) {
        const loudOk = await generateDirectorContinuationAsNewMessage(latestTurn);
        if (loudOk) return true;

        // 兼容兜底：只有 quiet-to-loud API 不存在/失败时才尝试原生 Continue。
        if (typeof context?.generate === 'function') {
            try {
                await context.generate('continue');
                return true;
            } catch (e) {
                console.warn(`[${EXT}] fallback generate(continue) failed`, e);
            }
        }

        if (typeof context?.executeSlashCommandsWithOptions === 'function') {
            try {
                await context.executeSlashCommandsWithOptions('/continue');
                return true;
            } catch {}
        }

        const continueButton = document.querySelector(
            '#continue_but, button#continue_but, .continue-button, [data-testid="continue-button"], [data-generation-type="continue"]'
        );
        if (continueButton && !continueButton.disabled) {
            try { continueButton.click(); return true; } catch {}
        }

        return false;
    }

    // 最后一条是玩家消息时才使用真正的普通生成。
    if (typeof context?.generate === 'function') {
        try {
            await context.generate('normal');
            return true;
        } catch (e) {
            console.warn(`[${EXT}] context.generate(normal) failed`, e);
        }
    }

    const send = document.querySelector('#send_but, button#send_but, .send-button, [data-testid="send-button"]');
    if (send && !send.disabled) {
        try { send.click(); return true; } catch {}
    }

    if (typeof context?.executeSlashCommandsWithOptions === 'function') {
        try {
            await context.executeSlashCommandsWithOptions('/trigger');
            return true;
        } catch {}
    }

    return false;
}

function setActionButtonsBusy(busy) {
    document.querySelectorAll('#hibiya-director-root [data-director-action]').forEach(btn => {
        btn.classList.toggle('is-busy', busy);
        btn.setAttribute('aria-busy', busy ? 'true' : 'false');
    });
}

async function executeOneShot(instruction, triggerNow = true, options = {}) {
    const source = String(options?.source || 'generic');

    if (actionLock) {
        notify('上一项操作刚刚触发，请等一秒。', 'warning');
        return false;
    }

    const conflict = directorOneShotConflictReason({ source });
    if (conflict) {
        notify(conflict, 'warning');
        return false;
    }

    actionLock = true;
    setActionButtonsBusy(true);

    try {
        await beginTimeTransaction({
            source,
            policy: String(options?.timePolicy || currentTimePolicy()),
            targetDate: String(options?.targetDate || ''),
            targetTime: String(options?.targetTime || ''),
            targetLabel: String(options?.targetLabel || ''),
            fallbackElapsedMinutes: options?.fallbackElapsedMinutes,
            force: true,
        });
        await applyPersistentPrompt();
        const armed = await armOneShot(instruction);
        if (!armed) {
            state.timePendingTransaction = null;
            await saveStateToMetadata();
            await applyPersistentPrompt();
            return false;
        }

        if (!triggerNow) {
            notify('一次性命令已装载，将作用于下一次生成。', 'success');
            return true;
        }

        const ok = await triggerGenerationRobust();
        if (!ok) {
            notify('命令已装载，但自动生成入口不可用；请手动点一次发送。', 'warning');
            return true;
        }

        if (oneShotClearTimer) clearTimeout(oneShotClearTimer);

        // quiet-to-loud 路径会在内部 GENERATION_ENDED 时先清掉一次性提示；
        // 只有此刻仍处于 armed 状态才需要90秒异常兜底。
        if (oneShotArmed) {
            oneShotClearTimer = setTimeout(() => clearOneShotPrompt(), 90000);
        }
        notify('导演命令已触发。', 'success');
        return true;
    } finally {
        setTimeout(() => {
            actionLock = false;
            setActionButtonsBusy(false);
        }, 900);
    }
}


// ============================================================
// v3.8.4 剧情自主推进：两个互不重叠的一次性导演动作
// ============================================================

async function advanceCurrentPlotOneStep() {
    // 该功能的语义是“继续演”，不是时间快进、不是指定人物互动、也不是强制制造事件。
    // 为避免女主幕后镜头与主角连续性锚点混用，v3.8.4 首版仅作用于陈予哲主线。
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('“推动当前剧情”首版只作用于陈予哲主线。请先退出女主幕后视角。', 'warning');
        return false;
    }

    const instruction = [
        '【推动当前剧情｜一次性自然续演】',
        '玩家本轮不指定新的具体行动，授权AI从最近已生成正文的精确终点继续自然演绎。',
        '- 必须从上一条可见正文最后已经发生的动作、位置和对白“之后”继续；不得重新铺陈本轮已经完成的进门、移动、对话、训练步骤或场景开头。',
        '- 向前推进一个有实际内容的“小节点”即可，不要求结束整段场景，也不要求跳到下一个大事件。',
        '- 既然本按钮要求“实际推进一个小节点”，只要本轮确实发生了有来有回的对白、人物完成了数个连续动作或信息交换，世界时间就不得保持完全不变：通常至少自然经过1分钟，较完整的小段对话可按1～3分钟结算。只有真正同一瞬间的单一表情/一句即时反应才允许0分钟。',
        '- 这里的1～3分钟只是眼前互动的自然耗时，不是等待授权；仍然禁止为了凑时间跳到十几分钟后、下一顿饭或下一场事件。',
        '- 当前世界按自身因果正常运行：NPC可以主动说话、行动、想起事情、收到合理消息，学校/家庭/篮球/日程也可以自然产生新的信息或事件。',
        '- 新事件不是禁区；如果按照当前时间、地点、人物动机和既定日程本来就合理发生，就正常让它发生。',
        '- 但不得为了证明“推进了”而硬造事件、强塞女主、制造巧合、事故、突然转学生、无铺垫重大冲突或与当前生活无关的戏剧性插曲。',
        '- 若当前存在持续场景，就只在该持续场景内部自然推进，不擅自离开或结束；若篮球比赛正在进行，则继续真实比赛进程，不另开外部事件。',
        '- 遵守当前主角代行强度。低风险连续动作可以自然补全；涉及陈予哲的重大态度、恋爱表态、承诺、选择路线或其他高影响决定时，停在适合玩家回应的位置。',
        '- 不得把“推动当前剧情”写进正文，也不得输出导演说明。'
    ].join('\n');

    return await executeOneShot(instruction, true, { source: 'advanceCurrentPlot', fallbackElapsedMinutes: 1 });
}

async function introduceWorldActiveEvent() {
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('“世界主动事件”只作用于陈予哲主线。请先退出女主幕后视角。', 'warning');
        return false;
    }
    if (state.sceneActive && !state.sceneClosing) {
        notify('当前有持续场景锁定。“世界主动事件”会主动引入新变量，请先结束当前持续场景；如果只是想让眼前场景继续，请使用“推动当前剧情”。', 'warning');
        return false;
    }
    if (state.basketballLedger?.active) {
        notify('正式比赛正在进行。“世界主动事件”不会插入比赛；请继续使用篮球系统或“推动当前剧情”。', 'warning');
        return false;
    }

    const instruction = [
        '【世界主动事件｜一次性提高事件密度】',
        '玩家明确授权世界在保持现实性与连续性的前提下，于当前主线主动引入一个新的、值得处理的剧情变量。',
        '- 先读取当前日期、时间、地点、校园日程、篮球安排、既有人际关系、家庭生活和最近已经发生的事情，再选择“此刻最合理”的一个新变量。',
        '- 优先级：现实校园日常 / 人际往来 / 篮球安排 / 家庭生活 / 学校通知 / 已有NPC主动行动 / 合理邀约或消息。事件规模默认小到中等。',
        '- 可以让已有角色主动联系、带来新信息或提出合理活动；也可以出现课程、社团、比赛、家庭或城市生活自然产生的变化。',
        '- 不得把“新事件”机械理解为随机抽一名女主送到陈予哲面前；若某女主此刻没有合理出现或联系理由，就不要强行使用她。',
        '- 禁止用车祸、重病、犯罪、神秘陌生人、突然转学生、无铺垫家庭巨变、强制告白、异常天气等高戏剧性手段刷存在感；除非此前已有明确因果铺垫。',
        '- 不得改写、撤销或倒带上一幕。新事件必须发生在上一幕终点之后，并通过现实的消息、来访、通知、偶遇、日程变化或其他合理路径进入。',
        '- 本轮应让新变量真正进入可互动状态，但不要强行替陈予哲完成重大选择；在他需要决定如何回应时可以停下。',
        '- 本按钮只是提高一次事件密度；完成本轮后恢复普通世界节奏，不建立持续场景。正文不得提及导演按钮或后台规则。'
    ].join('\n');

    return await executeOneShot(instruction, true, { source: 'worldActiveEvent', fallbackElapsedMinutes: 1 });
}


// ============================================================
// v2.0 持续场景导演
// ============================================================

async function startPersistentSceneGoal() {
    if (actionLock) {
        notify('上一项导演操作还在处理中。', 'warning');
        return false;
    }
    const conflict = directorOneShotConflictReason({ source: 'sceneStart' });
    if (conflict) {
        notify(conflict, 'warning');
        return false;
    }
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('当前正在女主幕后视角。请先返回陈予哲，再开启新的“当前持续场景”，避免主角场景与幕后镜头互相覆盖。', 'warning');
        return false;
    }

    const textarea = document.getElementById('hibiya-scene-goal');
    const goal = String(textarea?.value || '').trim();

    if (!goal) {
        notify('先输入当前持续场景目标。', 'warning');
        return false;
    }

    actionLock = true;
    setActionButtonsBusy(true);

    try {
        state.sceneGoal = goal;
        state.sceneActive = true;
        state.sceneClosing = false;
        state.sceneStartedAt = Date.now();

        await saveStateToMetadata();
        await beginTimeTransaction({ source: 'persistentSceneStart', policy: 'auto_scene', force: true });
        await applyPersistentPrompt();
        renderStateToUi();

        const ok = await triggerGenerationRobust();

        if (!ok) {
            notify('持续场景已保存，但自动生成入口不可用；手动发送下一条消息即可开始。', 'warning');
            return true;
        }

        notify('持续场景已启用。之后会跨轮保持，直到你主动结束。', 'success');
        return true;
    } finally {
        setTimeout(() => {
            actionLock = false;
            setActionButtonsBusy(false);
        }, 900);
    }
}

async function requestEndCurrentScene() {
    if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
        notify('当前正在女主幕后视角。请先返回陈予哲，再收束主角持续场景。', 'warning');
        return false;
    }
    if (oneShotArmed || state.relationshipAutopilotPending) {
        notify(oneShotArmed
            ? '上一项一次性导演命令仍未完成，不能同时收束持续场景。'
            : '关系自动驾驶正在等待结算，不能同时收束持续场景。', 'warning');
        return false;
    }
    if (!state.sceneActive) {
        notify('当前没有持续场景需要结束。', 'warning');
        return false;
    }

    if (state.sceneClosing) {
        notify('当前场景已经在等待下一轮收束。', 'info');
        return false;
    }

    state.sceneClosing = true;

    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderStateToUi();

    const goal = String(state.sceneGoal || '').trim();

    await executeOneShot(
        `【结束当前持续场景】当前持续场景为：“${goal}”。本轮请在不突兀、不跳步的前提下自然完成当前场景：先处理眼前最后必要的动作或对话，再把这一场景收束到完整结束点，并只做最小幅度的后续时间/地点过渡。不要立刻开启新的大型事件。`,
        true,
        { source: 'sceneClose', timePolicy: 'auto_close' }
    );

    return true;
}

async function finalizeSceneCloseAfterGeneration() {
    if (!state.sceneActive || !state.sceneClosing) return false;

    state.sceneGoal = '';
    state.sceneActive = false;
    state.sceneClosing = false;
    state.sceneStartedAt = null;

    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderStateToUi();

    const textarea = document.getElementById('hibiya-scene-goal');
    if (textarea) textarea.value = '';

    notify('当前持续场景已结束，后续恢复正常世界推进。', 'success');
    return true;
}



// ============================================================
// v3.8.0 东京自由行动地图：交互、地点发现、移动与时间结算
// ============================================================

let mapOpen = false;
let mapRenderFrame = 0;
let mapDragState = null;
let mapTravelCommitTimer = null;
let mapLayerVisibility = new Set(Object.keys(MAP_CATEGORY_META));

const MAP_REGION_PRESETS = Object.freeze({
    nagatacho:{lat:35.6768,lng:139.7400,zoom:14},
    hibiya:{lat:35.6745,lng:139.7600,zoom:14},
    marunouchi:{lat:35.6810,lng:139.7650,zoom:14},
    shinjuku:{lat:35.6909,lng:139.7003,zoom:13},
    shibuya:{lat:35.6630,lng:139.7000,zoom:13},
    ikebukuro:{lat:35.7295,lng:139.7120,zoom:13},
    asakusa:{lat:35.7135,lng:139.7990,zoom:13},
    bay:{lat:35.6400,lng:139.7900,zoom:12},
    west:{lat:35.6850,lng:139.5500,zoom:11},
});

function syncMapFabPosition() {
    const main = document.getElementById('hibiya-fab');
    const mapFab = document.getElementById('hibiya-map-fab');
    if (!main || !mapFab) return;
    const r = main.getBoundingClientRect();
    const size = mapFab.offsetWidth || 48;
    const gap = 8;
    let left = r.left + (r.width - size) / 2;
    let top = r.top - size - gap;
    if (top < 8) top = r.bottom + gap;
    left = Math.max(8, Math.min(window.innerWidth - size - 8, left));
    top = Math.max(8, Math.min(window.innerHeight - size - 8, top));
    mapFab.style.left = `${left}px`;
    mapFab.style.top = `${top}px`;
    mapFab.style.right = 'auto';
    mapFab.style.bottom = 'auto';
}

function mapClamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function mapProject(lat, lng, zoom) {
    const scale = MAP_TILE_SIZE * Math.pow(2, zoom);
    const clampedLat = mapClamp(Number(lat) || 0, -85.05112878, 85.05112878);
    const sin = Math.sin(clampedLat * Math.PI / 180);
    return {
        x: (Number(lng) + 180) / 360 * scale,
        y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
    };
}

function mapUnproject(x, y, zoom) {
    const scale = MAP_TILE_SIZE * Math.pow(2, zoom);
    const lng = x / scale * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / scale;
    const lat = 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat, lng };
}

function mapDistanceKm(a, b) {
    if (!a || !b) return Infinity;
    const rad = d => d * Math.PI / 180;
    const R = 6371;
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLng / 2);
    const h = s1*s1 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*s2*s2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isMapLocationDiscovered(location) {
    if (!location?.hiddenUntilDiscovered) return true;
    return (state.mapDiscoveredLocations || []).includes(location.id);
}

function getMapVisibleLocations() {
    const zoom = Number(state.mapView?.zoom || MAP_DEFAULT_VIEW.zoom);
    return MAP_LOCATIONS.filter(location =>
        isMapLocationDiscovered(location) &&
        mapLayerVisibility.has(location.category) &&
        zoom >= Number(location.minZoom || MAP_MIN_ZOOM)
    );
}

function normalizeMapLocationText(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[\s·・,，。.!！?？()（）\[\]【】]/g, '');
}

function inferCurrentMapLocation() {
    const world = getLatestStatData()?.世界状态 || {};
    const text = normalizeMapLocationText(`${world.location || ''} ${world.current_scene || ''}`);
    if (text) {
        let best = null;
        let bestLen = 0;
        for (const location of MAP_LOCATIONS) {
            if (!isMapLocationDiscovered(location) && location.private) continue;
            for (const alias of [location.name, ...(location.aliases || [])]) {
                const key = normalizeMapLocationText(alias);
                if (key && text.includes(key) && key.length > bestLen) {
                    best = location;
                    bestLen = key.length;
                }
            }
        }
        if (best) {
            state.mapCurrentLocationId = best.id;
            return best;
        }
    }
    return MAP_LOCATION_BY_ID.get(state.mapCurrentLocationId) || MAP_LOCATION_BY_ID.get('fujiwara_home');
}

function getMapWorldDateTime() {
    const world = getLatestStatData()?.世界状态 || {};
    return {
        date: String(world.date || GAME_START_WORLD.date),
        weekday: String(world.weekday || GAME_START_WORLD.weekday),
        time: String(world.time || GAME_START_WORLD.time),
        location: String(world.location || GAME_START_WORLD.location),
    };
}

function weekdayZhFromDate(dateText) {
    const m = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2])-1, Number(m[3])));
    return ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'][d.getUTCDay()];
}

function addMinutesToWorldDateTime(dateText, timeText, minutes) {
    const dm = String(dateText || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = String(timeText || '').match(/^(\d{1,2}):(\d{2})/);
    if (!dm || !tm) return {date:GAME_START_WORLD.date,time:GAME_START_WORLD.time,weekday:GAME_START_WORLD.weekday};
    const dt = new Date(Date.UTC(Number(dm[1]), Number(dm[2])-1, Number(dm[3]), Number(tm[1]), Number(tm[2])));
    dt.setUTCMinutes(dt.getUTCMinutes() + Math.max(0, Math.round(Number(minutes) || 0)));
    const date = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth()+1).padStart(2,'0')}-${String(dt.getUTCDate()).padStart(2,'0')}`;
    const time = `${String(dt.getUTCHours()).padStart(2,'0')}:${String(dt.getUTCMinutes()).padStart(2,'0')}`;
    return {date,time,weekday:weekdayZhFromDate(date)};
}

function estimateMapTravel(origin, destination) {
    if (!origin || !destination) return null;
    if (origin.id === destination.id) return { minutes:0, mode:'已在此地', distanceKm:0 };
    if (origin.parent && origin.parent === destination.parent) return { minutes:4, mode:'校内步行', distanceKm:0.2 };
    if (origin.id === destination.parent || destination.id === origin.parent) return { minutes:5, mode:'校内步行', distanceKm:0.3 };
    if ((origin.parent === 'hibiya_high_school' && destination.id === 'hibiya_high_school') ||
        (destination.parent === 'hibiya_high_school' && origin.id === 'hibiya_high_school')) {
        return { minutes:5, mode:'校内步行', distanceKm:0.3 };
    }

    const distanceKm = mapDistanceKm(origin, destination);
    let minutes;
    let mode;
    if (distanceKm <= 1.2) {
        minutes = Math.round(4 + distanceKm * 12);
        mode = '步行';
    } else if (distanceKm <= 4) {
        minutes = Math.round(10 + distanceKm * 5.2);
        mode = '步行 / 地铁';
    } else if (distanceKm <= 18) {
        minutes = Math.round(16 + distanceKm * 2.1);
        mode = '地铁 / JR';
    } else if (distanceKm <= 45) {
        minutes = Math.round(24 + distanceKm * 1.45);
        mode = 'JR / 地铁';
    } else {
        minutes = Math.round(32 + distanceKm * 1.15);
        mode = '铁路 / 换乘';
    }

    const time = getMapWorldDateTime().time;
    const hour = Number(String(time).split(':')[0]);
    if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) minutes += Math.min(8, Math.max(2, Math.round(distanceKm / 4)));
    return { minutes:Math.max(3, minutes), mode, distanceKm };
}

function mapIntentMatches(location, intent) {
    if (!intent) return true;
    const uses = (location.uses || []).join(' ');
    const category = location.category;
    const rules = {
        walk: ['leisure','landmark','shrine'],
        food: ['daily','shopping','entertainment'],
        shop: ['shopping'],
        basketball: ['basketball'],
        study: ['school'],
        movie: ['entertainment','shopping'],
        shrine: ['shrine'],
        event: ['event'],
        transport: ['transport'],
        home: ['home'],
    };
    if ((rules[intent] || []).includes(category)) return true;
    if (intent === 'food' && /吃饭|餐饮|咖啡|甜品/.test(uses)) return true;
    if (intent === 'study' && /自习|学习|查资料|研究/.test(uses)) return true;
    if (intent === 'movie' && /电影|娱乐/.test(uses)) return true;
    return false;
}

function mapCategoryIcon(location) {
    return MAP_CATEGORY_META[location?.category]?.icon || '📍';
}

function mapCategoryLabel(location) {
    return MAP_CATEGORY_META[location?.category]?.label || '地点';
}

function renderMapLayers() {
    const host = document.getElementById('hibiya-map-layers');
    if (!host) return;
    host.innerHTML = Object.entries(MAP_CATEGORY_META).map(([key, meta]) => `
        <label class="hibiya-map-layer-chip">
            <input type="checkbox" value="${esc(key)}" ${mapLayerVisibility.has(key) ? 'checked' : ''}>
            <span>${meta.icon} ${esc(meta.label)}</span>
        </label>
    `).join('');
    host.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.addEventListener('change', () => {
            if (input.checked) mapLayerVisibility.add(input.value);
            else mapLayerVisibility.delete(input.value);
            closeMapPopup();
            scheduleMapRender();
            renderMapSidebar('default');
        });
    });
}

function setMapView(lat, lng, zoom = state.mapView?.zoom || MAP_DEFAULT_VIEW.zoom, persist = true) {
    state.mapView = {
        lat: mapClamp(Number(lat) || MAP_DEFAULT_VIEW.lat, -85, 85),
        lng: mapClamp(Number(lng) || MAP_DEFAULT_VIEW.lng, -180, 180),
        zoom: Math.round(mapClamp(Number(zoom) || MAP_DEFAULT_VIEW.zoom, MAP_MIN_ZOOM, MAP_MAX_ZOOM)),
    };
    if (persist) saveStateToMetadata();
    closeMapPopup();
    scheduleMapRender();
}

function focusMapLocation(location, zoom = null) {
    if (!location) return;
    const targetZoom = zoom ?? Math.max(Number(location.minZoom || 12), 14);
    setMapView(location.lat, location.lng, targetZoom);
}

function scheduleMapRender() {
    if (!mapOpen) return;
    if (mapRenderFrame) cancelAnimationFrame(mapRenderFrame);
    mapRenderFrame = requestAnimationFrame(() => {
        mapRenderFrame = 0;
        renderInteractiveMap();
    });
}

function renderInteractiveMap() {
    const viewport = document.getElementById('hibiya-map-viewport');
    const tiles = document.getElementById('hibiya-map-tiles');
    const markers = document.getElementById('hibiya-map-markers');
    const worldLayer = document.getElementById('hibiya-map-world');
    if (!viewport || !tiles || !markers || !worldLayer || !mapOpen) return;
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width < 50 || height < 50) return;

    worldLayer.style.transform = 'translate(0px, 0px)';
    const view = state.mapView || MAP_DEFAULT_VIEW;
    const zoom = Math.round(mapClamp(view.zoom, MAP_MIN_ZOOM, MAP_MAX_ZOOM));
    const center = mapProject(view.lat, view.lng, zoom);
    const topLeft = {x:center.x - width/2, y:center.y - height/2};
    const n = Math.pow(2, zoom);
    const startX = Math.floor(topLeft.x / MAP_TILE_SIZE) - 1;
    const endX = Math.floor((topLeft.x + width) / MAP_TILE_SIZE) + 1;
    const startY = Math.max(0, Math.floor(topLeft.y / MAP_TILE_SIZE) - 1);
    const endY = Math.min(n - 1, Math.floor((topLeft.y + height) / MAP_TILE_SIZE) + 1);

    const tileHtml = [];
    for (let ty = startY; ty <= endY; ty++) {
        for (let tx = startX; tx <= endX; tx++) {
            const wrappedX = ((tx % n) + n) % n;
            const left = tx * MAP_TILE_SIZE - topLeft.x;
            const top = ty * MAP_TILE_SIZE - topLeft.y;
            tileHtml.push(`<img class="hibiya-map-tile" draggable="false" alt="" src="https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png" style="left:${Math.round(left)}px;top:${Math.round(top)}px">`);
        }
    }
    tiles.innerHTML = tileHtml.join('');
    tiles.querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.classList.add('is-error'), {once:true}));

    const projected = getMapVisibleLocations().map(location => {
        const p = mapProject(location.lat, location.lng, zoom);
        return {location,x:p.x-topLeft.x,y:p.y-topLeft.y};
    }).filter(item => item.x > -80 && item.y > -80 && item.x < width+80 && item.y < height+80);

    const markerItems = [];
    if (zoom <= 13) {
        const buckets = new Map();
        for (const item of projected) {
            const key = `${Math.floor(item.x/64)}:${Math.floor(item.y/64)}`;
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push(item);
        }
        for (const group of buckets.values()) {
            if (group.length === 1) markerItems.push({type:'single',...group[0]});
            else {
                markerItems.push({
                    type:'cluster',
                    x:group.reduce((a,b)=>a+b.x,0)/group.length,
                    y:group.reduce((a,b)=>a+b.y,0)/group.length,
                    items:group,
                });
            }
        }
    } else {
        projected.forEach(item => markerItems.push({type:'single',...item}));
    }

    const current = inferCurrentMapLocation();
    const currentId = current?.id || '';
    markers.innerHTML = markerItems.map((item, index) => {
        if (item.type === 'cluster') {
            return `<button type="button" class="hibiya-map-cluster" data-map-cluster="${index}" style="left:${Math.round(item.x)}px;top:${Math.round(item.y)}px" title="${item.items.length}个地点，点击放大">${item.items.length}</button>`;
        }
        const location = item.location;
        const isCurrent = location.id === currentId;
        return `<button type="button" class="hibiya-map-marker ${isCurrent?'is-current':''}" data-map-location="${esc(location.id)}" style="left:${Math.round(item.x)}px;top:${Math.round(item.y)}px" title="${esc(location.name)}"><span class="hibiya-map-pin">📍</span><span class="hibiya-map-pin-icon">${mapCategoryIcon(location)}</span></button>`;
    }).join('');

    const clusters = markerItems.filter(item => item.type === 'cluster');
    markers.querySelectorAll('[data-map-cluster]').forEach((button, idx) => {
        const item = clusters[idx];
        button.addEventListener('click', event => {
            event.stopPropagation();
            const avgLat = item.items.reduce((a,b)=>a+b.location.lat,0)/item.items.length;
            const avgLng = item.items.reduce((a,b)=>a+b.location.lng,0)/item.items.length;
            setMapView(avgLat, avgLng, Math.min(MAP_MAX_ZOOM, zoom+2));
        });
    });

    markers.querySelectorAll('[data-map-location]').forEach(button => {
        button.addEventListener('click', event => {
            event.stopPropagation();
            const location = MAP_LOCATION_BY_ID.get(button.dataset.mapLocation);
            if (!location) return;
            const rect = viewport.getBoundingClientRect();
            const b = button.getBoundingClientRect();
            showMapPopup(location, b.left-rect.left+b.width/2, b.top-rect.top);
            renderMapSidebar('location', location);
        });
    });
}

function closeMapPopup() {
    const popup = document.getElementById('hibiya-map-popup');
    if (popup) popup.hidden = true;
}

function showMapPopup(location, x, y) {
    const popup = document.getElementById('hibiya-map-popup');
    const viewport = document.getElementById('hibiya-map-viewport');
    if (!popup || !viewport || !location) return;
    const current = inferCurrentMapLocation();
    const travel = current ? estimateMapTravel(current, location) : null;
    const world = getMapWorldDateTime();
    const arrival = travel ? addMinutesToWorldDateTime(world.date, world.time, travel.minutes) : null;
    const travelText = travel?.minutes === 0 ? '当前就在这里' : travel ? `${travel.mode} · 约${travel.minutes}分钟${arrival ? ` · 预计${arrival.time}抵达` : ''}` : '暂无路线估算';
    popup.innerHTML = `
        <button class="hibiya-map-popup-close" type="button" aria-label="关闭地点介绍">×</button>
        <div class="hibiya-map-popup-title">${mapCategoryIcon(location)} ${esc(location.name)}</div>
        <div class="hibiya-map-popup-meta">${esc(mapCategoryLabel(location))}${location.area ? ` · ${esc(location.area)}` : ''}</div>
        <div class="hibiya-map-popup-desc">${esc(location.description || '')}</div>
        <div class="hibiya-map-popup-uses">${(location.uses || []).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
        ${location.worldbook?.length ? `<div class="hibiya-map-popup-book">关联设定：${location.worldbook.map(esc).join(' / ')}</div>` : ''}
        <div class="hibiya-map-popup-travel">${esc(travelText)}</div>
        <div class="hibiya-map-popup-actions">
            <button type="button" data-map-focus="${esc(location.id)}">居中查看</button>
            <button type="button" class="hibiya-map-go" data-map-go="${esc(location.id)}" ${travel?.minutes===0?'disabled':''}>前往</button>
        </div>`;
    popup.hidden = false;
    const maxLeft = Math.max(8, viewport.clientWidth - 292);
    const maxTop = Math.max(8, viewport.clientHeight - 250);
    popup.style.left = `${Math.round(mapClamp(x + 16, 8, maxLeft))}px`;
    popup.style.top = `${Math.round(mapClamp(y - 22, 8, maxTop))}px`;
    popup.querySelector('.hibiya-map-popup-close')?.addEventListener('click', closeMapPopup);
    popup.querySelector('[data-map-focus]')?.addEventListener('click', () => focusMapLocation(location));
    popup.querySelector('[data-map-go]')?.addEventListener('click', () => requestMapTravel(location.id));
}

function renderMapSidebar(mode='default', location=null) {
    const host = document.getElementById('hibiya-map-sidebar-content');
    if (!host) return;
    const current = inferCurrentMapLocation();
    const world = getMapWorldDateTime();
    const all = MAP_LOCATIONS.filter(item => isMapLocationDiscovered(item));

    if (mode === 'location' && location) {
        const travel = current ? estimateMapTravel(current, location) : null;
        const arrival = travel ? addMinutesToWorldDateTime(world.date, world.time, travel.minutes) : null;
        host.innerHTML = `
            <div class="hibiya-map-side-kicker">已选择地点</div>
            <h3>${mapCategoryIcon(location)} ${esc(location.name)}</h3>
            <p>${esc(location.description || '')}</p>
            <div class="hibiya-map-side-list">${(location.uses||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
            ${location.fictional ? '<div class="hibiya-map-side-note">私人住宅使用游戏区域锚点，不对应现实个人门牌。</div>' : ''}
            <div class="hibiya-map-route-card">
                <strong>${travel?.minutes===0?'当前地点':travel?`${travel.mode} · 约${travel.minutes}分钟`:'暂无路线估算'}</strong>
                ${arrival && travel?.minutes ? `<span>预计 ${arrival.date} ${arrival.time} 抵达</span>` : ''}
            </div>
            <button class="hibiya-map-side-go" type="button" data-map-side-go="${esc(location.id)}" ${travel?.minutes===0?'disabled':''}>前往这里</button>`;
        host.querySelector('[data-map-side-go]')?.addEventListener('click', () => requestMapTravel(location.id));
        return;
    }

    let candidates = all.filter(item => item.id !== current?.id && !item.parent);
    let title = '现在可以去哪？';
    let subtitle = '按当前位置与交通时间给你几个能直接点开的地点。';
    const intent = document.getElementById('hibiya-map-intent')?.value || '';
    if (mode === 'intent' && intent) {
        candidates = candidates.filter(item => mapIntentMatches(item, intent));
        title = document.getElementById('hibiya-map-intent')?.selectedOptions?.[0]?.textContent || '目的地推荐';
        subtitle = '按你想做的事情筛选，不需要先知道东京有什么。';
    }
    candidates = candidates
        .map(item => ({item, travel: current ? estimateMapTravel(current,item) : null}))
        .filter(row => row.travel && Number.isFinite(row.travel.minutes))
        .sort((a,b)=>a.travel.minutes-b.travel.minutes)
        .slice(0, mode === 'nearby' ? 8 : 6);

    host.innerHTML = `
        <div class="hibiya-map-side-kicker">📍 ${esc(world.location || current?.name || '当前位置')}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(subtitle)}</p>
        <div class="hibiya-map-recommendations">
            ${candidates.length ? candidates.map(({item,travel})=>`
                <button type="button" class="hibiya-map-recommend" data-map-recommend="${esc(item.id)}">
                    <span class="hibiya-map-recommend-icon">${mapCategoryIcon(item)}</span>
                    <span class="hibiya-map-recommend-main"><strong>${esc(item.name)}</strong><small>${esc((item.uses||[]).slice(0,3).join(' · '))}</small></span>
                    <span class="hibiya-map-recommend-time">约${travel.minutes}分</span>
                </button>`).join('') : '<div class="hibiya-map-empty">当前筛选下没有可显示地点。</div>'}
        </div>`;
    host.querySelectorAll('[data-map-recommend]').forEach(button => {
        button.addEventListener('click', () => {
            const item = MAP_LOCATION_BY_ID.get(button.dataset.mapRecommend);
            if (!item) return;
            focusMapLocation(item, Math.max(13, Number(item.minZoom || 12)));
            setTimeout(() => renderMapSidebar('location', item), 40);
        });
    });
}

function updateMapWorldSummary() {
    const el = document.getElementById('hibiya-map-world-summary');
    if (!el) return;
    const world = getMapWorldDateTime();
    el.textContent = `${world.date} ${world.weekday} ${world.time} · ${world.location}`;
}

function setMapOpen(open) {
    mapOpen = !!open;
    const panel = document.getElementById('hibiya-map-panel');
    const fab = document.getElementById('hibiya-map-fab');
    if (!panel || !fab) return;
    if (mapOpen && panelOpen) setPanelOpen(false);
    panel.classList.toggle('is-open', mapOpen);
    panel.setAttribute('aria-hidden', mapOpen ? 'false' : 'true');
    fab.classList.toggle('is-open', mapOpen);
    if (mapOpen) {
        const current = inferCurrentMapLocation();
        if (!state.mapView || !Number.isFinite(Number(state.mapView.lat))) state.mapView = {...MAP_DEFAULT_VIEW};
        if (current && (!state.mapViewTouched || state.mapView.zoom < 10)) {
            state.mapView = {lat:current.lat,lng:current.lng,zoom:13};
        }
        updateMapWorldSummary();
        renderMapLayers();
        renderMapSidebar('default');
        setTimeout(scheduleMapRender, 30);
    } else {
        closeMapPopup();
        if (state.mapView) saveStateToMetadata();
    }
}

function bindMapUi() {
    const fab = document.getElementById('hibiya-map-fab');
    const viewport = document.getElementById('hibiya-map-viewport');
    if (!fab || !viewport) return;

    fab.addEventListener('click', () => setMapOpen(!mapOpen));
    document.getElementById('hibiya-map-close')?.addEventListener('click', () => setMapOpen(false));
    document.getElementById('hibiya-map-zoom-in')?.addEventListener('click', () => setMapView(state.mapView.lat,state.mapView.lng,state.mapView.zoom+1));
    document.getElementById('hibiya-map-zoom-out')?.addEventListener('click', () => setMapView(state.mapView.lat,state.mapView.lng,state.mapView.zoom-1));
    document.getElementById('hibiya-map-current')?.addEventListener('click', () => {
        const current = inferCurrentMapLocation();
        if (current) focusMapLocation(current, Math.max(13, Number(current.minZoom||12)));
        renderMapSidebar('default');
    });
    document.getElementById('hibiya-map-nearby')?.addEventListener('click', () => renderMapSidebar('nearby'));
    document.getElementById('hibiya-map-intent')?.addEventListener('change', event => {
        if (event.target.value) renderMapSidebar('intent');
        else renderMapSidebar('default');
    });
    document.getElementById('hibiya-map-region')?.addEventListener('change', event => {
        const preset = MAP_REGION_PRESETS[event.target.value];
        if (preset) setMapView(preset.lat,preset.lng,preset.zoom);
        event.target.value = '';
    });
    document.getElementById('hibiya-map-layers-toggle')?.addEventListener('click', () => {
        const layers = document.getElementById('hibiya-map-layers');
        if (!layers) return;
        layers.hidden = !layers.hidden;
    });

    viewport.addEventListener('wheel', event => {
        if (!mapOpen) return;
        event.preventDefault();
        const delta = event.deltaY < 0 ? 1 : -1;
        setMapView(state.mapView.lat,state.mapView.lng,state.mapView.zoom+delta);
    }, {passive:false});

    viewport.addEventListener('dblclick', event => {
        if (event.target.closest('button')) return;
        setMapView(state.mapView.lat,state.mapView.lng,state.mapView.zoom+1);
    });

    viewport.addEventListener('pointerdown', event => {
        if (event.button !== 0 || event.target.closest('button')) return;
        const center = mapProject(state.mapView.lat,state.mapView.lng,state.mapView.zoom);
        mapDragState = {pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,center};
        viewport.setPointerCapture?.(event.pointerId);
        viewport.classList.add('is-dragging');
        closeMapPopup();
    });
    viewport.addEventListener('pointermove', event => {
        if (!mapDragState || event.pointerId !== mapDragState.pointerId) return;
        const dx = event.clientX - mapDragState.startX;
        const dy = event.clientY - mapDragState.startY;
        const worldLayer = document.getElementById('hibiya-map-world');
        if (worldLayer) worldLayer.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    const finishDrag = event => {
        if (!mapDragState || (event?.pointerId != null && event.pointerId !== mapDragState.pointerId)) return;
        const dx = (event?.clientX ?? mapDragState.startX) - mapDragState.startX;
        const dy = (event?.clientY ?? mapDragState.startY) - mapDragState.startY;
        const next = mapUnproject(mapDragState.center.x - dx, mapDragState.center.y - dy, state.mapView.zoom);
        mapDragState = null;
        viewport.classList.remove('is-dragging');
        const worldLayer = document.getElementById('hibiya-map-world');
        if (worldLayer) worldLayer.style.transform = 'translate(0px, 0px)';
        state.mapViewTouched = true;
        setMapView(next.lat,next.lng,state.mapView.zoom);
    };
    viewport.addEventListener('pointerup', finishDrag);
    viewport.addEventListener('pointercancel', finishDrag);
    viewport.addEventListener('click', event => {
        if (!event.target.closest('button')) closeMapPopup();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mapOpen) setMapOpen(false);
    });
}

function mapDiscoverySignature(raw) {
    return basketballLedgerEventSignature(`map:${raw}`);
}

function parseMapDiscoveryComments(text) {
    const source = String(text || '');
    const regex = /<!--\s*HIBIYA_MAP_DISCOVER\s*:\s*(\{[\s\S]*?\})\s*-->/gi;
    const found = [];
    let match;
    while ((match = regex.exec(source))) {
        try {
            const data = JSON.parse(match[1]);
            const id = String(data?.location_id || '');
            if (!MAP_LOCATION_BY_ID.has(id)) continue;
            if (!MAP_LOCATION_BY_ID.get(id)?.private) continue;
            found.push({id, raw:match[0]});
        } catch (error) {
            console.warn(`[${EXT}] map discovery parse failed`, error);
        }
    }
    return found;
}

async function processMapDiscoveryMarkers() {
    const latest = getLatestAssistantNarrativeMessage();
    if (!latest?.text) return false;
    const events = parseMapDiscoveryComments(latest.text);
    if (!events.length) return false;
    state.mapProcessedDiscoveryEvents = Array.isArray(state.mapProcessedDiscoveryEvents) ? state.mapProcessedDiscoveryEvents : [];
    state.mapDiscoveredLocations = Array.isArray(state.mapDiscoveredLocations) ? state.mapDiscoveredLocations : ['fujiwara_home'];
    let changed = false;
    for (const event of events) {
        const sig = mapDiscoverySignature(`${latest.index}:${event.raw}`);
        if (state.mapProcessedDiscoveryEvents.includes(sig)) continue;
        state.mapProcessedDiscoveryEvents.push(sig);
        if (!state.mapDiscoveredLocations.includes(event.id)) {
            state.mapDiscoveredLocations.push(event.id);
            changed = true;
            const location = MAP_LOCATION_BY_ID.get(event.id);
            notify(`地图已记录新地点：${location?.name || event.id}`, 'success');
        }
    }
    state.mapProcessedDiscoveryEvents = state.mapProcessedDiscoveryEvents.slice(-60);
    if (changed || events.length) {
        await saveStateToMetadata();
        await applyPersistentPrompt();
        if (mapOpen) {
            renderMapLayers();
            renderMapSidebar('default');
            scheduleMapRender();
        }
    }
    return changed;
}

async function requestMapTravel(locationId) {
    const destination = MAP_LOCATION_BY_ID.get(String(locationId || ''));
    if (!destination || !isMapLocationDiscovered(destination)) return false;
    if (state.mapPendingTravel) {
        notify('上一段地图移动仍在等待生成结算。', 'warning');
        return false;
    }
    if (state.sceneActive) {
        notify('当前有持续场景。先在导演控制里结束当前场景，再使用地图前往其他地点。', 'warning');
        return false;
    }
    const bball = getBasketballViewState?.();
    if (bball?.active) {
        notify('比赛正在进行中，不能从地图直接离开赛场。', 'warning');
        return false;
    }

    const origin = inferCurrentMapLocation();
    if (!origin) {
        notify('无法从当前世界状态识别出发地点。', 'warning');
        return false;
    }
    const travel = estimateMapTravel(origin,destination);
    if (!travel || travel.minutes <= 0) {
        notify('当前已经在这个地点。', 'info');
        return false;
    }
    const world = getMapWorldDateTime();
    const arrival = addMinutesToWorldDateTime(world.date,world.time,travel.minutes);
    const privateNote = destination.private ? '\n\n这是私人住宅：本次只保证合理抵达门前/附近，能否进入由当前邀请和剧情条件决定。' : '';
    const ok = window.confirm(
        `前往：${destination.name}\n\n当前：${world.location} · ${world.time}\n交通：${travel.mode}\n预计用时：约${travel.minutes}分钟\n预计抵达：${arrival.date} ${arrival.time}${privateNote}`
    );
    if (!ok) return false;

    state.mapPendingTravel = {
        originId:origin.id,
        originName:world.location || origin.name,
        destinationId:destination.id,
        destinationName:destination.name,
        minutes:travel.minutes,
        mode:travel.mode,
        startDate:world.date,
        startTime:world.time,
        expectedDate:arrival.date,
        expectedWeekday:arrival.weekday,
        expectedTime:arrival.time,
        requestedAt:Date.now(),
    };
    await saveStateToMetadata();

    const instruction = [
        `玩家已经通过东京地图明确选择：陈予哲从“${world.location || origin.name}”前往“${destination.name}”。`,
        `当前世界时间：${world.date} ${world.weekday} ${world.time}。`,
        `地图交通估算：${travel.mode}，约${travel.minutes}分钟；目标抵达时间固定为 ${arrival.date} ${arrival.weekday} ${arrival.time}。`,
        '- 这是“前往目的地”而不是瞬间传送。请根据现实东京环境，用合理的步行、地铁、JR、换乘或短距离步行完成移动。',
        '- 可以压缩没有互动价值的候车、车厢和步行过程，不必逐站报站；但必须让时间与空间真实经过。',
        '- 不得为了通勤强行制造核心女主偶遇、事故、冲突、突发暴雨或新的重大支线。若途中没有既定事件，正常抵达即可。',
        `- 本轮结束时必须已经抵达“${destination.name}”或其合理入口/门前，世界状态地点应对应这里，时间应到 ${arrival.time}。`,
        destination.private ? '- 这是私人住宅。抵达地址/门前不等于自动进入住宅；是否能进入必须服从当前邀请、家庭规则、安保与人物行为。' : '',
        '- 正文不得提到地图按钮、预计时间计算、后台结算或导演命令。',
    ].filter(Boolean).join('\n');

    const armed = await executeOneShot(instruction, true, {
        source: 'mapTravel',
        timePolicy: 'external_fixed',
        targetDate: arrival.date,
        targetTime: arrival.time,
        targetLabel: destination.name,
    });
    if (!armed) {
        state.mapPendingTravel = null;
        await saveStateToMetadata();
        return false;
    }
    setMapOpen(false);
    notify(`正在前往${destination.name}，抵达后将统一结算到 ${arrival.time}。`,'success');
    return true;
}

function schedulePendingMapTravelCommit() {
    if (!state.mapPendingTravel) return;
    if (mapTravelCommitTimer) clearTimeout(mapTravelCommitTimer);
    mapTravelCommitTimer = setTimeout(() => {
        mapTravelCommitTimer = null;
        finalizePendingMapTravel();
    }, 1900);
}

async function finalizePendingMapTravel() {
    const pending = state.mapPendingTravel;
    if (!pending) return false;
    if (Date.now() - Number(pending.requestedAt || 0) > 10 * 60 * 1000) {
        state.mapPendingTravel = null;
        if (state.timePendingTransaction?.source === 'mapTravel') state.timePendingTransaction = null;
        await saveStateToMetadata();
        await applyPersistentPrompt();
        return false;
    }
    const destination = MAP_LOCATION_BY_ID.get(pending.destinationId);
    if (!destination) {
        state.mapPendingTravel = null;
        if (state.timePendingTransaction?.source === 'mapTravel') state.timePendingTransaction = null;
        await saveStateToMetadata();
        await applyPersistentPrompt();
        return false;
    }
    const ok = await completeExternalTimeTransaction(
        { date: pending.expectedDate, time: pending.expectedTime },
        {
            reason: 'map-travel-arrival',
            location: destination.name,
            elapsedMinutes: pending.minutes,
        }
    );
    if (!ok) {
        schedulePendingMapTravelCommit();
        return false;
    }
    state.mapCurrentLocationId = destination.id;
    if (destination.private && !state.mapDiscoveredLocations.includes(destination.id)) {
        state.mapDiscoveredLocations.push(destination.id);
    }
    state.mapPendingTravel = null;
    state.mapView = {lat:destination.lat,lng:destination.lng,zoom:Math.max(13,Number(destination.minZoom||12))};
    await saveStateToMetadata();
    await applyPersistentPrompt();
    updateMapWorldSummary();
    renderCurrentStatus();
    renderWorldStatus();
    if (mapOpen) {
        renderMapSidebar('default');
        scheduleMapRender();
    }
    notify(`已抵达${destination.name} · 世界时间 ${pending.expectedTime}`,'success');
    return true;
}

// ============================================================
// 可拖动悬浮球
// ============================================================

function clampFabPosition(x, y) {
    const fab = document.getElementById('hibiya-fab');
    const size = fab?.offsetWidth || 54;
    const margin = 8;

    return {
        x: Math.max(margin, Math.min(window.innerWidth - size - margin, x)),
        y: Math.max(margin, Math.min(window.innerHeight - size - margin, y)),
    };
}

function setFabPosition(x, y, persist = true) {
    const fab = document.getElementById('hibiya-fab');
    if (!fab) return;

    const p = clampFabPosition(x, y);
    fab.style.left = `${p.x}px`;
    fab.style.top = `${p.y}px`;
    fab.style.right = 'auto';
    fab.style.bottom = 'auto';

    if (persist) {
        try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch {}
    }

    syncMapFabPosition();
    if (panelOpen) positionPanelNearFab();
}

function loadFabPosition() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch {}

    if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
        setFabPosition(saved.x, saved.y, false);
    } else {
        setFabPosition(Math.max(12, window.innerWidth - 78), Math.max(12, window.innerHeight - 150), false);
    }
}

function positionPanelNearFab() {
    const fab = document.getElementById('hibiya-fab');
    const panel = document.getElementById('hibiya-panel');
    if (!fab || !panel) return;

    const fr = fab.getBoundingClientRect();
    const panelW = Math.min(540, Math.max(340, window.innerWidth - 24));
    const panelH = Math.min(800, Math.max(380, window.innerHeight - 32));
    const gap = 12, margin = 8;

    let left = fr.right - panelW;
    let top = fr.top - panelH - gap;

    if (top < margin) top = fr.bottom + gap;

    left = Math.max(margin, Math.min(window.innerWidth - panelW - margin, left));
    top = Math.max(margin, Math.min(window.innerHeight - panelH - margin, top));

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
}

function bindFabDrag() {
    const fab = document.getElementById('hibiya-fab');
    if (!fab) return;

    let active = false;
    let pointerId = null;
    let startClientX = 0;
    let startClientY = 0;
    let startFabX = 0;
    let startFabY = 0;
    let dragging = false;

    const begin = (clientX, clientY, id = null) => {
        const rect = fab.getBoundingClientRect();

        active = true;
        pointerId = id;
        startClientX = clientX;
        startClientY = clientY;
        startFabX = rect.left;
        startFabY = rect.top;
        dragging = false;

        fab.classList.add('is-grabbed');
        document.documentElement.classList.add('hibiya-dragging-fab');
    };

    const move = (clientX, clientY) => {
        if (!active) return;

        const dx = clientX - startClientX;
        const dy = clientY - startClientY;

        if (!dragging && Math.hypot(dx, dy) > 4) {
            dragging = true;
            fab.classList.add('is-dragging');
        }

        if (!dragging) return;

        setFabPosition(startFabX + dx, startFabY + dy, false);
    };

    const finish = () => {
        if (!active) return;

        fab.classList.remove('is-grabbed', 'is-dragging');
        document.documentElement.classList.remove('hibiya-dragging-fab');

        if (dragging) {
            const rect = fab.getBoundingClientRect();

            try {
                localStorage.setItem(POS_KEY, JSON.stringify({
                    x: rect.left,
                    y: rect.top
                }));
            } catch {}

            fab.dataset.justDragged = '1';
            setTimeout(() => {
                delete fab.dataset.justDragged;
            }, 180);
        }

        active = false;
        pointerId = null;
        dragging = false;
    };

    fab.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        begin(e.clientX, e.clientY, e.pointerId);
        e.preventDefault();
        e.stopPropagation();
    });

    // 关键热修：移动与松手监听整个window，不再依赖悬浮球自身持续收到move事件。
    window.addEventListener('pointermove', e => {
        if (!active) return;
        if (pointerId !== null && e.pointerId !== pointerId) return;

        move(e.clientX, e.clientY);

        if (dragging) {
            e.preventDefault();
        }
    }, { passive: false });

    window.addEventListener('pointerup', e => {
        if (!active) return;
        if (pointerId !== null && e.pointerId !== pointerId) return;
        finish();
    });

    window.addEventListener('pointercancel', e => {
        if (!active) return;
        if (pointerId !== null && e.pointerId !== pointerId) return;
        finish();
    });

    window.addEventListener('blur', finish);

    fab.addEventListener('click', e => {
        if (fab.dataset.justDragged === '1') {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }

        setPanelOpen(!panelOpen);
    });

    fab.addEventListener('dragstart', e => e.preventDefault());
}

// ============================================================
// UI
// ============================================================

function createUi() {
    if (document.getElementById('hibiya-director-root')) return;

    const root = document.createElement('div');
    root.id = 'hibiya-director-root';
    root.innerHTML = `
        <button id="hibiya-fab" type="button" title="拖动移动；单击打开"><span class="hibiya-fab-icon">🎛</span><span id="hibiya-fab-perspective">陈</span></button>
        <button id="hibiya-map-fab" type="button" title="打开东京自由行动地图" aria-label="打开东京自由行动地图">🗺</button>

        <section id="hibiya-panel" aria-hidden="true">
            <header class="hibiya-panel-head">
                <div class="hibiya-panel-title">
                    <strong>日比谷世界控制台</strong>
                    <span id="hibiya-director-summary"></span>
                </div>
                <button id="hibiya-close" type="button">×</button>
            </header>

            <nav class="hibiya-tabs">
                <button class="hibiya-tab is-active" data-tab="current" type="button">📍 当前状态</button>
                <button class="hibiya-tab" data-tab="status" type="button">📅 世界状态</button>
                <button class="hibiya-tab" data-tab="basketball" type="button">🏀 篮球控制</button>
                <button class="hibiya-tab" data-tab="todo" type="button">✅ 待办事项</button>
                <button class="hibiya-tab" data-tab="director" type="button">🎛 导演控制</button>
            </nav>

            <div class="hibiya-tab-page is-active" data-page="current">
                <div class="hibiya-current-scroll">

                    <section class="hibiya-current-overview">
                        <div class="hibiya-current-overview-time-head">
                            <div class="hibiya-current-overview-row">
                                <span>时间</span>
                                <strong id="hibiya-current-time">—</strong>
                            </div>
                            <button id="hibiya-current-time-edit" class="hibiya-current-mini-btn" type="button">编辑</button>
                        </div>

                        <div id="hibiya-environment-summary" class="hibiya-environment-summary hibiya-current-environment"></div>
                        <div id="hibiya-time-diagnostic" class="hibiya-current-time-diagnostic">时间结算：等待首轮</div>

                        <div id="hibiya-current-time-editor" class="hibiya-current-time-editor" hidden>
                            <div class="hibiya-current-editor-grid">
                                <label>日期<input id="hibiya-manual-current-date" type="date"></label>
                                <label>时间<input id="hibiya-manual-current-time" type="time" step="60"></label>
                                <label>季节
                                    <select id="hibiya-manual-season">
                                        <option value="春季">春季</option><option value="夏季">夏季</option><option value="秋季">秋季</option><option value="冬季">冬季</option>
                                    </select>
                                </label>
                                <label>天气
                                    <select id="hibiya-manual-weather">
                                        <option>晴</option><option>晴间多云</option><option>多云</option><option>阴</option><option>小雨</option><option>中雨</option><option>大雨</option><option>雷阵雨</option><option>小雪</option><option>中雪</option><option>大雪</option><option>雨夹雪</option><option>雾</option>
                                    </select>
                                </label>
                                <label>温度 °C<input id="hibiya-manual-temperature" type="number" step="1" min="-20" max="50"></label>
                                <label>天色阶段<input id="hibiya-manual-daylight" type="text" placeholder="如：下午 / 日落后薄暮"></label>
                                <label>日出<input id="hibiya-manual-sunrise" type="time" step="60"></label>
                                <label>日落<input id="hibiya-manual-sunset" type="time" step="60"></label>
                                <label class="hibiya-current-editor-wide">季节阶段<input id="hibiya-manual-season-phase" type="text" placeholder="如：春季，新学年时段"></label>
                            </div>
                            <div class="hibiya-current-editor-note">手动保存会直接校正最新MVU中的当前时间/自然环境，并从该值继续自动推进；不会锁死后续时间。</div>
                            <div class="hibiya-current-editor-actions">
                                <button id="hibiya-current-env-recalc" type="button">按日期/时间重算自然环境</button>
                                <button id="hibiya-current-auto-reset" type="button">重置为系统自动值</button>
                                <button id="hibiya-current-edit-cancel" type="button">取消</button>
                                <button id="hibiya-current-edit-save" class="is-primary" type="button">保存手动修正</button>
                            </div>
                        </div>

                        <div class="hibiya-current-overview-row">
                            <span>地点</span>
                            <strong id="hibiya-current-place">—</strong>
                        </div>
                        <div class="hibiya-current-overview-scene" id="hibiya-current-scene-summary">—</div>
                    </section>

                    <section class="hibiya-current-card">
                        <div class="hibiya-current-card-head">
                            <div>
                                <h3>👥 当前重要人物 / 场景人物</h3>
                                <p>只显示此刻实际在场、正在参与当前镜头的已登记重要角色；不把最近出现过或仅被提到的人算作在场。</p>
                            </div>
                            <span id="hibiya-current-people-count" class="hibiya-current-count">0人</span>
                        </div>
                        <div id="hibiya-current-people" class="hibiya-current-people"></div>
                    </section>

                    <section class="hibiya-current-card">
                        <div class="hibiya-current-card-head">
                            <div>
                                <h3>💞 关系变化记录</h3>
                                <p>自动记录五位核心女主最近20次关系数值或关系阶段变化。</p>
                            </div>
                            <span id="hibiya-history-count" class="hibiya-current-count">0条</span>
                        </div>

                        <div class="hibiya-current-card-actions">
                            <button id="hibiya-current-refresh" type="button">刷新当前状态</button>
                            <button id="hibiya-history-clear" type="button">清空关系记录</button>
                        </div>

                        <div id="hibiya-relation-history" class="hibiya-relation-history"></div>
                    </section>

                </div>
            </div>

            <div class="hibiya-tab-page" data-page="status">
                <div class="hibiya-status-toolbar">
                    <div class="hibiya-status-diagnostics">
                        <span id="hibiya-status-diagnostic">MVU：连接中……</span>
                    </div>
                    <button id="hibiya-refresh-mvu" type="button">刷新数据</button>
                </div>

                <div class="hibiya-world-scroll">
                    <div class="hibiya-world-schedule">
                        <section class="hibiya-world-schedule-head">
                            <div>
                                <h3>📅 下一个重要事件</h3>
                                <p>赛事被淘汰后，该赛事之后的轮次会自动从未来日程隐藏。</p>
                            </div>
                        </section>

                        <div id="hibiya-next-important-event" class="hibiya-next-important-event"></div>
                        <div id="hibiya-important-schedule" class="hibiya-important-schedule"></div>
                    </div>

                    <div id="hibiya-status-host"></div>
                </div>
            </div>

            <div class="hibiya-tab-page" data-page="basketball">
                <div id="hibiya-basketball-page" class="hibiya-basketball-scroll">

                    <section class="hibiya-bball-hero">
                        <div class="hibiya-bball-hero-top">
                            <div>
                                <span id="hibiya-bball-kind" class="hibiya-bball-kicker">无比赛</span>
                                <h3 id="hibiya-bball-competition">无</h3>
                            </div>
                            <div id="hibiya-bball-score-display" class="hibiya-bball-score">0 : 0</div>
                        </div>

                        <div class="hibiya-bball-meta-grid">
                            <div><span>轮次</span><strong id="hibiya-bball-round">无</strong></div>
                            <div><span>对手</span><strong id="hibiya-bball-opponent">无</strong></div>
                            <div><span>状态</span><strong id="hibiya-bball-status">无</strong></div>
                            <div><span>对手锁定</span><strong id="hibiya-bball-lock">未锁定</strong></div>
                        </div>

                        <div class="hibiya-bball-target">
                            <span>赛果导演目标</span>
                            <strong id="hibiya-bball-outcome-target">无赛果导演目标</strong>
                        </div>
                    </section>

                    <section class="hibiya-card hibiya-match-control-card" data-match-panel>
                        <div class="hibiya-card-title-row">
                            <div>
                                <h3>📊 当前比赛快照与陈予哲个人数据</h3>
                                <p class="hibiya-help">节次、剩余时间、比分与个人数据统一保存为当前比赛快照；比赛未开始或终场收束时与“比赛编辑”共享冷却。</p>
                            </div>
                            <span class="hibiya-cooldown-badge">比赛内控制</span>
                        </div>

                        <div class="hibiya-bball-ledger-note">
                            <strong>单写入账本 v3</strong>
                            <span>比赛累计数据只由扩展按“上一轮总数 + 本轮DELTA”计算；MVU只做镜像，不再参与加总，彻底避免双倍计分和清零覆盖。</span>
                        </div>

                        <div class="hibiya-match-snapshot-position">
                            <label>当前节次
                                <select data-match-control id="hibiya-edit-match-period">
                                    <option>第一节</option>
                                    <option>第二节</option>
                                    <option>第三节</option>
                                    <option>第四节</option>
                                    <option>加时赛</option>
                                </select>
                            </label>
                            <label>比赛剩余时间
                                <input
                                    data-match-control
                                    id="hibiya-edit-match-clock"
                                    type="text"
                                    inputmode="numeric"
                                    maxlength="5"
                                    value="10:00"
                                    placeholder="MM:SS"
                                >
                            </label>
                        </div>

                        <div class="hibiya-snapshot-help">
                            保存后，节次、时间、比分和个人数据共同构成当前比赛快照；“运行”只从该快照之后继续。
                        </div>

                        <div class="hibiya-bball-score-edit">
                            <label>日比谷比分
                                <input data-match-control id="hibiya-edit-hibiya-score" type="number" min="0" step="1" value="0">
                            </label>
                            <label>对手比分
                                <input data-match-control id="hibiya-edit-opponent-score" type="number" min="0" step="1" value="0">
                            </label>
                        </div>

                        <div class="hibiya-bball-stat-grid">
                            <label>得分 PTS
                                <input data-match-control id="hibiya-edit-player-points" type="number" min="0" step="1" value="0">
                            </label>
                            <label>篮板 REB
                                <input data-match-control id="hibiya-edit-player-rebounds" type="number" min="0" step="1" value="0">
                            </label>
                            <label>助攻 AST
                                <input data-match-control id="hibiya-edit-player-assists" type="number" min="0" step="1" value="0">
                            </label>
                            <label>抢断 STL
                                <input data-match-control id="hibiya-edit-player-steals" type="number" min="0" step="1" value="0">
                            </label>
                            <label>盖帽 BLK
                                <input data-match-control id="hibiya-edit-player-blocks" type="number" min="0" step="1" value="0">
                            </label>
                            <label>失误 TOV
                                <input data-match-control id="hibiya-edit-player-turnovers" type="number" min="0" step="1" value="0">
                            </label>
                            <label>犯规 PF
                                <input data-match-control id="hibiya-edit-player-fouls" type="number" min="0" max="5" step="1" value="0">
                            </label>
                            <label>体能 0~100
                                <input data-match-control id="hibiya-edit-player-stamina" type="number" min="0" max="100" step="1" value="98">
                            </label>
                        </div>

                        <div class="hibiya-triple-actions">
                            <button data-match-control id="hibiya-bball-save-numbers" type="button">保存</button>
                            <button data-match-control id="hibiya-bball-reset-numbers" type="button">重置</button>
                            <button data-match-control data-director-action id="hibiya-bball-run-numbers" class="hibiya-primary" type="button">运行</button>
                        </div>

                        <div class="hibiya-match-lifecycle-actions">
                            <button id="hibiya-bball-start-match" data-director-action class="hibiya-primary" type="button">
                                开始比赛
                            </button>
                            <button id="hibiya-bball-end-match" data-director-action type="button">
                                结束比赛 · 自动模拟
                            </button>
                        </div>
                    </section>

                    <section class="hibiya-card hibiya-match-control-card" data-match-panel>
                        <div class="hibiya-card-title-row">
                            <div>
                                <h3>🎮 比赛编辑</h3>
                                <p class="hibiya-help">保存只保存配置；每点击一次“运行”只执行一次，不会持续重复。</p>
                            </div>
                            <span class="hibiya-cooldown-badge">一次性</span>
                        </div>

                        <label>目前状态
                            <select data-match-control id="hibiya-play-form">
                                <option>进入Zone形态</option>
                                <option>手感火热</option>
                                <option selected>手感正常</option>
                                <option>手感冰凉</option>
                            </select>
                        </label>

                        <label>进攻战术
                            <select data-match-control id="hibiya-play-offense">
                                <option>自动</option>
                                <option>助攻</option>
                                <option>三分</option>
                                <option>中距离</option>
                                <option>传外</option>
                                <option>传内</option>
                                <option>造犯规</option>
                                <option>背身单打</option>
                                <option>面框单打</option>
                                <option>拉开单打</option>
                                <option>高位策应</option>
                                <option>手递手</option>
                                <option>挡拆顺下</option>
                                <option>挡拆突破</option>
                                <option>挡拆外弹</option>
                                <option>三角进攻</option>
                            </select>
                        </label>

                        <label>防守战术
                            <select data-match-control id="hibiya-play-defense">
                                <option selected>自动</option>
                                <option>抢断</option>
                                <option>盖帽</option>
                                <option>防守篮板</option>
                                <option>干扰投篮</option>
                                <option>干扰传球</option>
                                <option>夹击</option>
                                <option>主动犯规</option>
                            </select>
                        </label>

                        <label class="hibiya-guaranteed-row">
                            <span>
                                <strong>100%成功</strong>
                                <small>开启后，非“自动”的进攻战术与防守战术必须同时实现。</small>
                            </span>
                            <input data-match-control id="hibiya-play-guaranteed" type="checkbox">
                        </label>

                        <div class="hibiya-triple-actions">
                            <button data-match-control id="hibiya-bball-save-play" type="button">保存</button>
                            <button data-match-control id="hibiya-bball-reset-play" type="button">重置</button>
                            <button data-match-control data-director-action id="hibiya-bball-run-play" class="hibiya-primary" type="button">运行</button>
                        </div>
                    </section>

                    <section class="hibiya-card hibiya-tournament-card">
                        <div class="hibiya-card-title-row">
                            <div>
                                <h3>🏆 赛事信息</h3>
                                <p class="hibiya-help">
                                    正常游玩时由AI/MVU自动维护。只有信息出错或你想人工指定时，才需要展开修改。
                                </p>
                            </div>
                            <span id="hibiya-tournament-lock-badge" class="hibiya-cooldown-badge">自动维护</span>
                        </div>

                        <div id="hibiya-tournament-readonly" class="hibiya-tournament-readonly">
                            <div><span>赛事</span><strong id="hibiya-tournament-view-competition">无</strong></div>
                            <div><span>当前轮次</span><strong id="hibiya-tournament-view-round">无</strong></div>
                            <div><span>对手高校</span><strong id="hibiya-tournament-view-opponent">无</strong></div>
                            <div><span>下一场</span><strong id="hibiya-tournament-view-datetime">未确定</strong></div>
                            <div><span>赛事状态</span><strong id="hibiya-tournament-view-status">无</strong></div>
                            <div><span>对手状态</span><strong id="hibiya-tournament-view-lock">未锁定</strong></div>
                        </div>

                        <div id="hibiya-tournament-readonly-actions" class="hibiya-row">
                            <button id="hibiya-bball-auto-opponent" type="button">自动确定并锁定对手</button>
                            <button id="hibiya-bball-open-tournament-editor" type="button">修改赛事信息</button>
                        </div>

                        <button
                            id="hibiya-bball-run-tournament-info"
                            class="hibiya-primary hibiya-tournament-run-button"
                            type="button"
                        >
                            运行赛事信息 · 进入备赛剧情
                        </button>

                        <div class="hibiya-tournament-auto-note">
                            “运行赛事信息”不会开始比赛或跳过备赛期；它只让下一轮对手成为剧情中的已知事实，并从当前时间继续正常备赛。
                        </div>

                        <div id="hibiya-tournament-editor" class="hibiya-tournament-editor" hidden>
                            <div class="hibiya-editor-divider"><span>手动修改赛事信息</span></div>

                            <label>赛事
                                <select id="hibiya-edit-competition-select">
                                    <option>自动</option>
                                </select>
                            </label>

                            <label id="hibiya-edit-competition-custom-wrap" hidden>自定义赛事
                                <input id="hibiya-edit-competition-custom" type="text" placeholder="输入赛事名称">
                            </label>

                            <label>当前轮次
                                <select id="hibiya-edit-round-select">
                                    <option>自动</option>
                                </select>
                            </label>

                            <label id="hibiya-edit-round-custom-wrap" hidden>自定义轮次
                                <input id="hibiya-edit-round-custom" type="text" placeholder="例如：资格赛 / 排位赛">
                            </label>

                            <label>对手高校
                                <select id="hibiya-edit-opponent-select">
                                    <option>自动</option>
                                </select>
                            </label>

                            <div id="hibiya-opponent-pool-label" class="hibiya-tournament-auto-note">
                                东京赛事候选池 · 10所真实高校
                            </div>

                            <label id="hibiya-edit-opponent-custom-wrap" hidden>自定义对手
                                <input id="hibiya-edit-opponent-custom" type="text" placeholder="输入现实存在的高校名称">
                            </label>

                            <div class="hibiya-row hibiya-auto-custom-row">
                                <label>下一场日期
                                    <select id="hibiya-edit-date-mode">
                                        <option>自动</option>
                                        <option>自定义</option>
                                    </select>
                                    <span id="hibiya-auto-date-preview" class="hibiya-inline-preview">自动</span>
                                </label>

                                <label>开赛时间
                                    <select id="hibiya-edit-time-mode">
                                        <option>自动</option>
                                        <option>自定义</option>
                                    </select>
                                    <span id="hibiya-auto-time-preview" class="hibiya-inline-preview">自动</span>
                                </label>
                            </div>

                            <label id="hibiya-edit-next-match-date-wrap" hidden>自定义日期
                                <input id="hibiya-edit-next-match-date" type="date">
                            </label>

                            <label id="hibiya-edit-next-match-time-wrap" hidden>自定义开赛时间
                                <input id="hibiya-edit-next-match-time" type="time">
                            </label>

                            <label>赛事状态
                                <select id="hibiya-edit-tournament-status">
                                    <option>自动</option>
                                    <option>待赛</option>
                                    <option>比赛中</option>
                                    <option>晋级</option>
                                    <option>淘汰</option>
                                    <option>赛事结束</option>
                                </select>
                            </label>

                            <div class="hibiya-tournament-auto-note">
                                默认自动维护：切换赛事或轮次后，日期和时间会按该赛事的项目赛历立即重算；只有选择“自定义”才保留人工日期/时间。切换赛事也不会继承上一赛事的淘汰状态、旧对手或旧赛果。
                            </div>

                            <div class="hibiya-row">
                                <button id="hibiya-bball-cancel-tournament-edit" type="button">取消修改</button>
                                <button id="hibiya-bball-save-tournament" class="hibiya-primary" type="button">保存赛事信息</button>
                            </div>
                        </div>
                    </section>


                    <section class="hibiya-card hibiya-tournament-history-card">
                        <div class="hibiya-card-title-row">
                            <div>
                                <h3>🏅 赛事履历</h3>
                                <p class="hibiya-help">
                                    每项正式赛事结束或被淘汰时自动冻结为长期记录。切换到下一项赛事不会覆盖过去成绩。
                                </p>
                            </div>
                            <span
                                id="hibiya-tournament-history-count"
                                class="hibiya-cooldown-badge"
                            >
                                0项
                            </span>
                        </div>

                        <div
                            id="hibiya-tournament-history-list"
                            class="hibiya-tournament-history-list"
                        ></div>

                        <button
                            id="hibiya-tournament-history-add"
                            type="button"
                            class="hibiya-history-add"
                        >
                            补录旧赛事
                        </button>
                    </section>

                    <section class="hibiya-card hibiya-bball-result-card">
                        <h3>🎯 本轮赛果控制</h3>
                        <p class="hibiya-help">
                            “直接战胜/输给”是强制最终结果；“结束比赛”在上方按当前局面随机模拟。三者都必须通过合理比赛过程到达终场。
                        </p>

                        <div class="hibiya-postgame-stat-config">
                            <label>赛后陈予哲个人数据
                                <select id="hibiya-postgame-stats-mode">
                                    <option>自动生成</option>
                                    <option>自定义</option>
                                </select>
                            </label>

                            <div class="hibiya-tournament-auto-note">
                                v3.5：自动生成不会直接提交。先生成预览，下面会显示本次最终个人数据；你可以直接修改。只有保存确认后，直接胜/负和自动终场才会解锁。
                            </div>

                            <div id="hibiya-postgame-preview-status" class="hibiya-postgame-preview-status">
                                尚未生成赛后数据预览。
                            </div>

                            <div id="hibiya-postgame-custom-wrap" class="hibiya-postgame-custom-grid">
                                <label>PTS
                                    <input id="hibiya-postgame-points" type="number" min="0" step="1">
                                </label>
                                <label>REB
                                    <input id="hibiya-postgame-rebounds" type="number" min="0" step="1">
                                </label>
                                <label>AST
                                    <input id="hibiya-postgame-assists" type="number" min="0" step="1">
                                </label>
                                <label>STL
                                    <input id="hibiya-postgame-steals" type="number" min="0" step="1">
                                </label>
                                <label>BLK
                                    <input id="hibiya-postgame-blocks" type="number" min="0" step="1">
                                </label>
                                <label>TOV
                                    <input id="hibiya-postgame-turnovers" type="number" min="0" step="1">
                                </label>
                                <label>PF
                                    <input id="hibiya-postgame-fouls" type="number" min="0" max="5" step="1">
                                </label>
                                <label>终场体能
                                    <input id="hibiya-postgame-stamina" type="number" min="0" max="100" step="1">
                                </label>
                            </div>

                            <div class="hibiya-postgame-preview-actions">
                                <button id="hibiya-postgame-generate" type="button">
                                    生成自动预览
                                </button>
                                <button id="hibiya-postgame-reset" type="button">
                                    重置
                                </button>
                                <button id="hibiya-postgame-save" class="hibiya-primary" type="button">
                                    保存赛后数据 · 解锁赛果
                                </button>
                            </div>
                        </div>

                        <div class="hibiya-bball-result-actions">
                            <button id="hibiya-bball-win" data-director-action class="hibiya-bball-win" type="button">
                                直接战胜该对手
                            </button>
                            <button id="hibiya-bball-lose" data-director-action class="hibiya-bball-lose" type="button">
                                输给该对手
                            </button>
                        </div>

                        <button id="hibiya-bball-clear-target" type="button">清除赛果导演目标</button>
                    </section>

                    <div id="hibiya-bball-confirm-modal" class="hibiya-bball-confirm" hidden>
                        <div class="hibiya-bball-confirm-box">
                            <span id="hibiya-bball-confirm-badge" class="hibiya-bball-confirm-badge"></span>
                            <h3 id="hibiya-bball-confirm-title">确认</h3>
                            <p id="hibiya-bball-confirm-text"></p>
                            <div class="hibiya-row">
                                <button id="hibiya-bball-confirm-no" type="button">否</button>
                                <button id="hibiya-bball-confirm-yes" class="hibiya-primary" type="button">是</button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            <div class="hibiya-tab-page" data-page="todo">
                <div class="hibiya-todo-scroll">
                    <section class="hibiya-current-card hibiya-todo-overview">
                        <div class="hibiya-current-card-head">
                            <div>
                                <h3>✅ 私人待办 / 已成立约定</h3>
                                <p>只记录陈予哲与具体人物已经约定好的未来事项；不复制赛事、体育大会、校历等世界日程。</p>
                            </div>
                            <span id="hibiya-todo-count" class="hibiya-current-count">0项</span>
                        </div>
                        <div id="hibiya-todo-conflicts"></div>
                        <div id="hibiya-todo-list" class="hibiya-todo-list"></div>
                    </section>

                    <details class="hibiya-card hibiya-todo-manual">
                        <summary>＋ 手动新增 / 修正待办</summary>
                        <div class="hibiya-todo-form">
                            <label>事项<input id="hibiya-todo-new-title" type="text" placeholder="例如：和千夏去学校参观"></label>
                            <label>相关人物<input id="hibiya-todo-new-person" type="text" placeholder="例如：藤原千夏"></label>
                            <div class="hibiya-row">
                                <label>日期<input id="hibiya-todo-new-date" type="date"></label>
                                <label>时间<input id="hibiya-todo-new-time" type="time"></label>
                            </div>
                            <div class="hibiya-row">
                                <label>地点<input id="hibiya-todo-new-location" type="text" placeholder="可留空"></label>
                                <label>预计分钟<input id="hibiya-todo-new-duration" type="number" min="0" step="5" placeholder="未知可留空"></label>
                            </div>
                            <button id="hibiya-todo-add" class="hibiya-primary" type="button">添加待办</button>
                        </div>
                    </details>

                    <details class="hibiya-card hibiya-todo-history-fold">
                        <summary>历史：已完成 / 已过期 / 已取消</summary>
                        <div id="hibiya-todo-history" class="hibiya-todo-list"></div>
                    </details>
                </div>
            </div>

            <div class="hibiya-tab-page" data-page="director">
                <div class="hibiya-director-scroll">

                    <div class="hibiya-one-shot-row">
                        <span id="hibiya-one-shot-state">一次性命令：无</span>
                        <button id="hibiya-clear-one-shot" type="button">清除</button>
                    </div>

                    <section class="hibiya-card hibiya-rel-autopilot-card">
                        <h3>💘 关系自动驾驶</h3>
                        <p class="hibiya-help">
                            只代理陈予哲一次“目标实际接收到”的有效关系行为。攻略/降值都可选择强度；请求强度只决定AI应尝试做多有分量的行为，最终数值幅度必须按正文实际行为强度结算。目标不在场时会尝试合理联系或主动寻找，无法合理接触则判定未执行。
                        </p>

                        <div id="hibiya-rel-auto-detected" class="hibiya-rel-auto-target" data-confidence="none">
                            当前目标：识别中
                        </div>

                        <div class="hibiya-row hibiya-rel-auto-target-row">
                            <label>目标方式
                                <select id="hibiya-rel-auto-target-mode">
                                    <option value="auto">自动识别</option>
                                    <option value="manual">手动指定</option>
                                </select>
                            </label>

                            <label>目标女主
                                <select id="hibiya-rel-auto-char">
                                    ${HEROINES.map(x => `<option>${esc(x)}</option>`).join('')}
                                </select>
                            </label>
                        </div>

                        <div class="hibiya-row hibiya-rel-auto-intensity-row">
                            <label>自动攻略强度
                                <select id="hibiya-rel-auto-positive-intensity">
                                    <option>轻微</option>
                                    <option selected>明显</option>
                                    <option>强力</option>
                                </select>
                            </label>

                            <label>自动降值强度
                                <select id="hibiya-rel-auto-negative-intensity">
                                    <option>轻微</option>
                                    <option selected>明显</option>
                                    <option>严重</option>
                                </select>
                            </label>
                        </div>

                        <div class="hibiya-row hibiya-rel-auto-actions">
                            <button id="hibiya-rel-auto-courtship" data-director-action class="hibiya-rel-auto-courtship" type="button">
                                💗 自动攻略 · 单次
                            </button>
                            <button id="hibiya-rel-auto-decrease" data-director-action class="hibiya-rel-auto-decrease" type="button">
                                💔 自动降值 · 单次
                            </button>
                        </div>

                        <div class="hibiya-rel-auto-rules">
                            <span>✓ 必须实际作用于目标</span>
                            <span>✓ 行为强度决定数值幅度</span>
                            <span>✓ 不读取女主幕后秘密</span>
                            <span>✓ 单次行为后交还控制</span>
                        </div>

                        <div id="hibiya-rel-auto-result" class="hibiya-rel-auto-result" data-pending="false">
                            最近结果：暂无
                        </div>
                    </section>

                    <section class="hibiya-card hibiya-perspective-card">
                        <h3>👁 女主视角 / 上帝控制</h3>
                        <p class="hibiya-help">
                            观察：只看她在哪里、在做什么、真实情绪和内心，不改变她的自主行动。控制：临时直接操控选中女主。一次只能选一个；女主私下信息不会自动泄漏给陈予哲。
                        </p>

                        <div id="hibiya-perspective-state" class="hibiya-perspective-state" data-mode="protagonist">
                            当前视角：陈予哲（主角）
                        </div>

                        <label>选择女主
                            <select id="hibiya-perspective-char">
                                ${HEROINES.map(x => `<option>${esc(x)}</option>`).join('')}
                            </select>
                        </label>

                        <div class="hibiya-row hibiya-perspective-mode-row">
                            <button id="hibiya-perspective-observe" data-director-action type="button">👁 观察并切入</button>
                            <button id="hibiya-perspective-control" data-director-action type="button">🎮 控制并切入</button>
                        </div>

                        <div class="hibiya-perspective-quick">
                            <button data-perspective-observe="where" data-director-action type="button">她在哪 / 在干嘛</button>
                            <button data-perspective-observe="mind" data-director-action type="button">看内心活动</button>
                            <button data-perspective-observe="reaction" data-director-action type="button">对主角的真实反应</button>
                            <button data-perspective-observe="full" data-director-action type="button">完整幕后视角</button>
                        </div>

                        <label>观察重点 / 控制指令
                            <textarea id="hibiya-perspective-command" rows="4" placeholder="观察模式：例如‘我想看她怎么消化刚才那场比赛’。控制模式：例如‘让她放学后主动去篮球馆外等陈予哲，但先不要发消息告诉他。’"></textarea>
                        </label>

                        <button id="hibiya-perspective-run" data-director-action class="hibiya-primary" type="button">按当前模式执行并生成</button>
                        <button id="hibiya-perspective-exit" type="button" class="hibiya-perspective-exit">↩ 退出女主视角 · 返回陈予哲</button>
                    </section>

                    <section class="hibiya-card">
                        <h3>🎚 持续导演参数</h3>
                        <label>剧情推进速度
                            <select id="hibiya-pacing">
                                <option>慢速</option><option>标准</option><option>快速</option><option>极速</option>
                            </select>
                        </label>

                        <label>当前攻略重点
                            <select id="hibiya-route">
                                <option>自动</option>
                                ${HEROINES.map(x => `<option>${esc(x)}</option>`).join('')}
                            </select>
                        </label>

                        <label>攻略倾向
                            <select id="hibiya-route-strength">
                                <option>自然</option><option>倾向</option><option>主线</option>
                            </select>
                        </label>

                        <label>剧情侧重
                            <select id="hibiya-story-focus">
                                <option>自动</option><option>校园日常</option><option>恋爱</option>
                                <option>篮球</option><option>友情</option><option>家庭生活</option>
                                <option>学习</option><option>综合</option>
                            </select>
                        </label>

                        <label>主角代行强度
                            <select id="hibiya-player-agency">
                                <option>严格玩家控制</option>
                                <option>有限代行</option>
                                <option>自然代行</option>
                            </select>
                        </label>

                        <div class="hibiya-row">
                            <label>对白密度
                                <select id="hibiya-dialogue-density">
                                    <option>简洁</option><option>标准</option><option>丰满</option>
                                </select>
                            </label>
                            <label>叙事密度
                                <select id="hibiya-narration-density">
                                    <option>简洁</option><option>标准</option><option>细致</option>
                                </select>
                            </label>
                        </div>

                        <label>NPC镜头强度
                            <select id="hibiya-npc-spotlight">
                                <option>背景化</option><option>正常</option><option>活跃</option>
                            </select>
                        </label>

                        <div id="hibiya-persistent-state" class="hibiya-persistent-state">当前持续参数：--</div>
                        <button id="hibiya-save-director" class="hibiya-primary" type="button">保存并更新 AI 持续参数</button>
                    </section>

                    <section class="hibiya-card">
                        <h3>🎞 剧情自主推进</h3>
                        <p class="hibiya-help">
                            不知道下一步输入什么时使用。“推动当前剧情”按现有因果自然续演，新事情该发生就会发生；“世界主动事件”则明确提高一次事件密度。二者都只作用一轮，不建立持续目标。
                        </p>
                        <div class="hibiya-row">
                            <button id="hibiya-advance-current" data-director-action class="hibiya-primary" type="button">▶ 推动当前剧情</button>
                            <button id="hibiya-world-event" data-director-action type="button">🎬 世界主动事件</button>
                        </div>
                        <p class="hibiya-help" style="margin-top:8px;">
                            推动当前剧情：继续眼前世界，不强求出事；只要实际推进了对白/动作小节点，世界时间也会自然前进至少约1分钟，而不是永远卡在同一分钟。世界主动事件：主动引入一个合理的新变量；持续场景、正式篮球比赛或女主幕后视角中会自动禁止。
                        </p>
                    </section>

                    <section class="hibiya-card">
                        <h3>⏩ 时间快进</h3>
                        <div class="hibiya-button-grid">
                            <button data-director-action data-time="下一节课" type="button">下一节课</button>
                            <button data-director-action data-time="午休" type="button">午休</button>
                            <button data-director-action data-time="放学" type="button">放学</button>
                            <button data-director-action data-time="晚上" type="button">晚上</button>
                            <button data-director-action data-time="第二天早晨" type="button">第二天</button>
                        </div>
                        <div class="hibiya-row">
                            <input id="hibiya-custom-date" type="date">
                            <input id="hibiya-custom-time" type="time">
                        </div>
                        <div class="hibiya-custom-time-tools">
                            <button id="hibiya-reset-custom-time" type="button" title="清空自选日期和时间">↺ 重置日期和时间</button>
                        </div>
                        <button id="hibiya-run-custom-time" data-director-action class="hibiya-primary" type="button">
                            快进到指定日期 / 时间并生成
                        </button>
                    </section>

                    <section class="hibiya-card">
                        <h3>👤 安排人物互动</h3>
                        <label>人物
                            <select id="hibiya-encounter-char">
                                ${ALL_CHARACTERS.map(x => `<option>${esc(x)}</option>`).join('')}
                            </select>
                        </label>
                        <label>模式
                            <select id="hibiya-encounter-mode">
                                <option value="自然">自然：推进到最近合理机会</option>
                                <option value="强制">强制：本轮进入该人物互动场景</option>
                            </select>
                        </label>
                        <button id="hibiya-run-encounter" data-director-action class="hibiya-primary" type="button">
                            安排互动并生成
                        </button>
                    </section>

                    <section class="hibiya-card">
                        <h3>❤️ 关系数据编辑（阶段 ↔ 三维联动）</h3>
                        <p class="hibiya-help">
                            关系阶段表示客观关系；亲近/信任/恋爱情感决定同一阶段里的深浅。手动修改可以只推进一次，也可以主动锁定。第一次手动修改会自动保存修改前精确快照。
                        </p>
                        <div id="hibiya-rel-override-state" class="hibiya-rel-override-state">
                            当前角色：未启用AI手动关系覆盖
                        </div>
                        <label>角色
                            <select id="hibiya-rel-char">
                                ${HEROINES.map(x => `<option>${esc(x)}</option>`).join('')}
                            </select>
                        </label>

                        <div class="hibiya-rel-grid">
                            <label>亲近度<input id="hibiya-rel-closeness" type="number" min="0" max="100"></label>
                            <label>信任度<input id="hibiya-rel-trust" type="number" min="0" max="100"></label>
                            <label>恋爱情感<input id="hibiya-rel-romance" type="number" min="0" max="100"></label>
                        </div>

                        <label>关系阶段
                            <select id="hibiya-rel-stage">
                                ${REL_STAGES.map(x => `<option>${esc(x)}</option>`).join('')}
                            </select>
                        </label>

                        <div id="hibiya-rel-range-info" class="hibiya-rel-range-info">阶段区间：--</div>
                        <div id="hibiya-rel-intensity-info" class="hibiya-rel-intensity-info">当前层内强度：--</div>
                        <div id="hibiya-rel-balance-warning" class="hibiya-rel-balance-warning">三维关系检查：--</div>

                        <button id="hibiya-rel-apply-natural" class="hibiya-primary" type="button">应用修改 · 从当前关系继续自然发展</button>
                        <button id="hibiya-rel-apply-lock" type="button" style="width:100%;margin-top:7px;">应用修改并锁定当前关系</button>
                        <div class="hibiya-row">
                            <button id="hibiya-rel-reload" type="button">重新读取 MVU</button>
                            <button id="hibiya-rel-unlock" type="button">从当前关系继续自然发展</button>
                        </div>
                        <button id="hibiya-rel-restore-snapshot" type="button" style="width:100%;margin-top:7px;">撤销手动修改 · 恢复修改前关系</button>
                        <button id="hibiya-rel-accept-snapshot" type="button" style="width:100%;margin-top:7px;">接受当前关系 · 清除修改前快照</button>
                    </section>

                    <section class="hibiya-card">
                        <h3>🎬 当前场景导演</h3>
                        <p class="hibiya-help">
                            默认把输入内容设为跨多轮持续场景。只要你不主动结束，AI不会自行跳出该场景；但仍会让场景内部正常向前推进，不允许原地拖延。
                        </p>

                        <div id="hibiya-scene-state" class="hibiya-scene-state">当前场景：无持续目标</div>

                        <textarea id="hibiya-scene-goal" rows="5"
                            placeholder="例如：和橘葵一起去吃午饭。重点是轻松自然的聊天和互动，不要急着结束饭局。"></textarea>

                        <div class="hibiya-row hibiya-scene-actions">
                            <button id="hibiya-start-scene" data-director-action class="hibiya-primary" type="button">
                                设为持续场景并生成
                            </button>
                            <button id="hibiya-end-scene" data-director-action type="button">
                                结束当前场景并生成
                            </button>
                        </div>
                    </section>

                    <section class="hibiya-card">
                        <h3>恢复</h3>
                        <button id="hibiya-reset-director" type="button">恢复导演参数为默认</button>
                    </section>
                </div>
            </div>
        </section>

        <section id="hibiya-map-panel" aria-hidden="true">
            <header class="hibiya-map-head">
                <div class="hibiya-map-title-wrap">
                    <strong>东京自由行动地图</strong>
                    <span id="hibiya-map-world-summary">—</span>
                </div>
                <button id="hibiya-map-close" type="button" aria-label="关闭地图">×</button>
            </header>

            <div class="hibiya-map-toolbar">
                <button id="hibiya-map-nearby" type="button">📍 附近</button>
                <select id="hibiya-map-intent" aria-label="我想做什么">
                    <option value="">🎯 我想做什么</option>
                    <option value="walk">散步 / 随便逛逛</option>
                    <option value="food">吃东西 / 咖啡</option>
                    <option value="shop">购物 / 买东西</option>
                    <option value="basketball">练篮球 / 看比赛</option>
                    <option value="study">学习 / 查资料</option>
                    <option value="movie">电影 / 娱乐</option>
                    <option value="shrine">神社 / 参拜</option>
                    <option value="event">季节活动 / 花火 / 祭典</option>
                    <option value="transport">交通枢纽</option>
                    <option value="home">回家 / 私人住宅</option>
                </select>
                <select id="hibiya-map-region" aria-label="区域探索">
                    <option value="">🗺 区域探索</option>
                    <option value="nagatacho">永田町 / 赤坂 / 纪尾井町</option>
                    <option value="hibiya">日比谷 / 有乐町 / 银座</option>
                    <option value="marunouchi">东京站 / 丸之内</option>
                    <option value="shinjuku">新宿</option>
                    <option value="shibuya">涩谷 / 原宿</option>
                    <option value="ikebukuro">池袋</option>
                    <option value="asakusa">浅草 / 墨田</option>
                    <option value="bay">台场 / 丰洲 / 有明</option>
                    <option value="west">东京西部 / 篮球远征</option>
                </select>
                <button id="hibiya-map-current" type="button">◎ 当前</button>
                <button id="hibiya-map-layers-toggle" type="button">☷ 图层</button>
            </div>

            <div id="hibiya-map-layers" class="hibiya-map-layers" hidden></div>

            <div class="hibiya-map-main">
                <div class="hibiya-map-canvas-shell">
                    <div id="hibiya-map-viewport" class="hibiya-map-viewport" tabindex="0" aria-label="东京交互地图。拖动平移，滚轮缩放，点击地点标记查看介绍。">
                        <div id="hibiya-map-world" class="hibiya-map-world">
                            <div id="hibiya-map-tiles" class="hibiya-map-tiles"></div>
                            <div id="hibiya-map-markers" class="hibiya-map-markers"></div>
                        </div>
                        <div id="hibiya-map-popup" class="hibiya-map-popup" hidden></div>
                        <div class="hibiya-map-zoom-controls">
                            <button id="hibiya-map-zoom-in" type="button" aria-label="放大地图">＋</button>
                            <button id="hibiya-map-zoom-out" type="button" aria-label="缩小地图">−</button>
                        </div>
                        <div class="hibiya-map-help">拖动 · 滚轮缩放 · 点击📍查看地点</div>
                        <div class="hibiya-map-attribution">© OpenStreetMap contributors</div>
                    </div>
                    <div id="hibiya-map-tile-status" class="hibiya-map-tile-status">地图瓦片联网加载；即使瓦片暂时失败，地点与前往功能仍可使用。</div>
                </div>

                <aside class="hibiya-map-sidebar">
                    <div id="hibiya-map-sidebar-content"></div>
                </aside>
            </div>
        </section>
    `;

    document.body.appendChild(root);
    ensureStatusTemplate();
    bindUi();
    bindFabDrag();
    bindMapUi();
    loadFabPosition();
    syncMapFabPosition();
    renderArmedState();
}

function setPanelOpen(open) {
    panelOpen = !!open;
    if (panelOpen && mapOpen) setMapOpen(false);
    const panel = document.getElementById('hibiya-panel');
    const fab = document.getElementById('hibiya-fab');
    if (!panel || !fab) return;

    panel.classList.toggle('is-open', panelOpen);
    panel.setAttribute('aria-hidden', panelOpen ? 'false' : 'true');
    fab.classList.toggle('is-open', panelOpen);

    if (panelOpen) {
        positionPanelNearFab();
        renderCurrentStatus();
        renderWorldStatus();
        renderBasketballControl(false);
        renderRelationEditor(false);
        renderStateToUi();
    }
}

function renderSceneGoalState() {
    const el = document.getElementById('hibiya-scene-state');
    const textarea = document.getElementById('hibiya-scene-goal');
    const endBtn = document.getElementById('hibiya-end-scene');

    if (!el) return;

    if (state.sceneActive && state.sceneClosing) {
        el.textContent = `当前场景：正在等待下一轮自然收束 · ${state.sceneGoal}`;
        el.dataset.state = 'closing';
    } else if (state.sceneActive) {
        el.textContent = `当前场景：持续中 · ${state.sceneGoal}`;
        el.dataset.state = 'active';
    } else {
        el.textContent = '当前场景：无持续目标';
        el.dataset.state = 'idle';
    }

    if (textarea && document.activeElement !== textarea) {
        textarea.value = state.sceneActive ? (state.sceneGoal || '') : '';
    }

    if (endBtn) {
        endBtn.disabled = !state.sceneActive || state.sceneClosing;
    }
}

function heroinePerspectiveShortName(name) {
    const map = {
        '藤原千夏': '千',
        '白石澪': '澪',
        '橘葵': '葵',
        '三浦夏帆': '帆',
        '御影玲奈': '玲',
    };
    return map[name] || '女';
}

function renderHeroinePerspectiveUi() {
    const mode = state.heroinePerspectiveMode || 'protagonist';
    const name = HEROINES.includes(state.heroinePerspectiveCharacter)
        ? state.heroinePerspectiveCharacter
        : '';

    const select = document.getElementById('hibiya-perspective-char');
    if (select && name && document.activeElement !== select) select.value = name;

    const stateEl = document.getElementById('hibiya-perspective-state');
    if (stateEl) {
        if (mode === 'observe' && name) {
            stateEl.textContent = `当前视角：${name} · 上帝观察`;
            stateEl.dataset.mode = 'observe';
        } else if (mode === 'control' && name) {
            stateEl.textContent = `当前控制：${name} · 玩家直接控制`;
            stateEl.dataset.mode = 'control';
        } else {
            stateEl.textContent = '当前视角：陈予哲（主角）';
            stateEl.dataset.mode = 'protagonist';
        }
    }

    const runBtn = document.getElementById('hibiya-perspective-run');
    if (runBtn) {
        runBtn.textContent = mode === 'control'
            ? '执行女主控制指令并生成'
            : '按观察重点生成女主幕后视角';
    }

    const exitBtn = document.getElementById('hibiya-perspective-exit');
    if (exitBtn) exitBtn.disabled = mode === 'protagonist';

    const fab = document.getElementById('hibiya-fab');
    const badge = document.getElementById('hibiya-fab-perspective');
    if (fab && badge) {
        const heroineActive = mode !== 'protagonist' && !!name;
        badge.textContent = heroineActive ? heroinePerspectiveShortName(name) : '陈';
        fab.classList.toggle('is-heroine-perspective', heroineActive);
        fab.dataset.perspectiveMode = heroineActive ? mode : 'protagonist';
        fab.title = heroineActive
            ? `当前：${name} · ${mode === 'control' ? '控制视角' : '观察视角'}；拖动移动；单击打开`
            : '当前：陈予哲主角视角；拖动移动；单击打开';
    }
}

async function saveHeroinePerspective(mode, name = '') {
    const normalizedMode = ['observe', 'control'].includes(mode) ? mode : 'protagonist';
    const normalizedName = HEROINES.includes(name) ? name : '';

    // 进入女主幕后镜头前固定陈予哲最后一个公开正文终点。
    // 退出后下一轮主角生成用这个锚点恢复，避免把女主私下场景接到陈予哲身上。
    if (normalizedMode !== 'protagonist' &&
        normalizedName &&
        (state.heroinePerspectiveMode || 'protagonist') === 'protagonist' &&
        !state.heroinePerspectiveReturnAnchor) {
        state.heroinePerspectiveReturnAnchor = captureCurrentProtagonistAnchor();
    }

    state.heroinePerspectiveMode = normalizedMode === 'protagonist' || !normalizedName
        ? 'protagonist'
        : normalizedMode;
    state.heroinePerspectiveCharacter = state.heroinePerspectiveMode === 'protagonist'
        ? ''
        : normalizedName;

    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderHeroinePerspectiveUi();
    renderStateToUi();
}

async function enterHeroinePerspective(mode, { generate = true } = {}) {
    if (generate) {
        const conflict = directorOneShotConflictReason({ source: 'heroinePerspective' });
        if (conflict) { notify(conflict, 'warning'); return false; }
    }
    const select = document.getElementById('hibiya-perspective-char');
    const name = String(select?.value || '');
    if (!HEROINES.includes(name)) {
        notify('请先选择一名女主。', 'warning');
        return false;
    }

    await saveHeroinePerspective(mode, name);

    if (!generate) {
        notify(`${name}已切换为${mode === 'control' ? '控制' : '观察'}视角。`, 'success');
        return true;
    }

    const instruction = mode === 'control'
        ? `【立即切入${name}控制视角】从当前时间线切到${name}此刻合理所在的场景。只交代她当前所处环境、已经自然发生的状态和眼前可感知的信息，不替她擅自做新的重大决定；在一个方便玩家直接操控${name}下一步行动或对白的位置停下。不要让陈予哲凭空出现在这里，也不要泄漏后台规则。`
        : `【立即观察${name}】自然切幕到${name}此刻合理所在的场景。以轻小说正文完整展现她现在在哪里、正在做什么、真实情绪和内心活动；如果近期发生过与陈予哲有关的重要互动，也写出她私下真实的消化与反应。她仍自主行动，不要为了观察强行制造新事件。陈予哲不会自动知道这些幕后内容。`;

    await executeOneShot(
        instruction,
        true,
        {
            source: mode === 'control' ? 'heroineControl' : 'heroineObserve',
            timePolicy: mode === 'control' ? 'auto_global' : 'parallel',
        }
    );
    return true;
}

function buildQuickHeroineObservationInstruction(name, kind) {
    const focusMap = {
        where: `重点观察${name}此刻合理的位置与正在做的事情。把她从上一段公开剧情离开镜头以后到现在的必要连续性自然补齐，同时允许写她当下真实情绪和少量内心，但不要强行制造事件。`,
        mind: `重点深入${name}此刻没有对任何人说出口的真实内心活动：她现在在意什么、烦恼什么、期待什么、是否有表面与内心不一致之处。必须建立在现有经历和关系上，不凭空增加秘密或感情。`,
        reaction: `重点观察${name}对陈予哲最近已经发生的行为、对白、比赛表现或两人互动的真实私人反应。区分她当时在人前表现与独处后的真实消化；如果没有足够相关事件，就只写她实际会有的想法，不强造恋爱反应。`,
        full: `完整展示${name}当前的幕后视角：合理位置、当前行为、外在状态、真实情绪、内心活动、对陈予哲近期相关事件的真实反应，以及她接下来“想做但尚未一定会做”的短期念头。用完整轻小说场景呈现，不要写成状态报告。`,
    };
    return `【${name}上帝观察｜${kind}】${focusMap[kind] || focusMap.full} 陈予哲与其他NPC不得因此自动获得这些私下信息。`;
}

async function runQuickHeroineObservation(kind) {
    const conflict = directorOneShotConflictReason({ source: 'heroinePerspective' });
    if (conflict) { notify(conflict, 'warning'); return; }
    const select = document.getElementById('hibiya-perspective-char');
    const name = String(select?.value || '');
    if (!HEROINES.includes(name)) {
        notify('请先选择一名女主。', 'warning');
        return;
    }

    if (state.heroinePerspectiveMode !== 'observe' || state.heroinePerspectiveCharacter !== name) {
        await saveHeroinePerspective('observe', name);
    }

    const instruction = buildQuickHeroineObservationInstruction(name, kind);
    state.heroinePerspectiveLastFocus = instruction.slice(0, 1200);
    await saveStateToMetadata();
    await executeOneShot(
        instruction,
        true,
        { source: 'heroineQuickObserve', timePolicy: 'parallel' }
    );
}

async function runHeroinePerspectiveCommand() {
    const conflict = directorOneShotConflictReason({ source: 'heroinePerspective' });
    if (conflict) { notify(conflict, 'warning'); return; }
    const select = document.getElementById('hibiya-perspective-char');
    const name = String(select?.value || state.heroinePerspectiveCharacter || '');
    if (!HEROINES.includes(name)) {
        notify('请先选择一名女主。', 'warning');
        return;
    }

    const textarea = document.getElementById('hibiya-perspective-command');
    const command = String(textarea?.value || '').trim();
    const mode = state.heroinePerspectiveMode === 'control' && state.heroinePerspectiveCharacter === name
        ? 'control'
        : 'observe';

    if (state.heroinePerspectiveCharacter !== name || state.heroinePerspectiveMode === 'protagonist') {
        await saveHeroinePerspective(mode, name);
    }

    if (mode === 'control') {
        if (!command) {
            notify('控制模式下请先写明你要她做什么。', 'warning');
            return;
        }
        state.heroinePerspectiveLastFocus = command.slice(0, 1200);
        await saveStateToMetadata();
        await executeOneShot(
            `【${name}直接控制指令｜玩家权威意图】${command}\n本轮把上述内容视为${name}的明确行动/对白/主动选择并自然执行，不得擅自改成相反行为。只控制${name}；其他角色照常自主。陈予哲重大恋爱或剧情决定仍保留给玩家，必要时停在他的回应点。正文不得提导演指令。`,
            true,
            { source: 'heroineControl', timePolicy: 'auto_global' }
        );
        return;
    }

    const focus = command || '完整观察她此刻合理位置、行为、真实情绪、内心活动，以及她对陈予哲近期相关互动的真实私人反应。';
    state.heroinePerspectiveLastFocus = focus.slice(0, 1200);
    await saveStateToMetadata();
    await executeOneShot(
        `【${name}观察重点】${focus}\n请以${name}为镜头中心写成完整轻小说场景。只观察，不操纵她；保持人物档案和当前关系，陈予哲不会自动知道这些幕后信息。`,
        true,
        { source: 'heroineObserve', timePolicy: 'parallel' }
    );
}

async function exitHeroinePerspective() {
    if (state.heroinePerspectiveMode === 'protagonist') {
        renderHeroinePerspectiveUi();
        return;
    }

    await clearOneShotPrompt();
    state.heroinePerspectiveMode = 'protagonist';
    state.heroinePerspectiveCharacter = '';
    state.heroinePerspectiveLastFocus = '';
    await saveStateToMetadata();
    await applyPersistentPrompt();
    renderHeroinePerspectiveUi();
    renderStateToUi();
    notify('已退出女主视角，返回陈予哲主角视角。幕后信息不会自动转化为陈予哲知识。', 'success');
}


// ============================================================
// v3.7.3 关系自动驾驶：单次有效攻略 / 降值 + 强度校准 + 场景连续性锁
// ============================================================

function countTextOccurrences(text, token) {
    const source = String(text || '');
    const needle = String(token || '');
    if (!source || !needle) return 0;

    let count = 0;
    let index = 0;
    while ((index = source.indexOf(needle, index)) !== -1) {
        count += 1;
        index += needle.length;
    }
    return count;
}

function getRecentNarrativeMessages(limit = 4) {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];

    return chat
        .filter(message => !message?.is_system)
        .slice(-Math.max(1, limit))
        .map(message => ({
            text: stripNonNarrativeStatusText(getChatMessageText(message)),
            isUser: !!message?.is_user,
        }))
        .filter(item => item.text);
}

function detectRelationshipAutopilotTarget() {
    const stat = getLatestStatData() || {};
    const world = stat?.世界状态 || {};
    const scenePeople = findCurrentSceneCharacters()
        .filter(person => HEROINES.includes(person.name));

    const scores = new Map(HEROINES.map(name => [name, {
        name,
        score: 0,
        reasons: [],
        inScene: scenePeople.some(person => person.name === name),
    }]));

    // scene_characters 是陈予哲主线“真实在场”的最高依据。
    for (const person of scenePeople) {
        const row = scores.get(person.name);
        row.score += 100;
        row.reasons.push('当前主线在场');
    }

    const worldScene = String(world?.current_scene || '');
    for (const name of HEROINES) {
        const meta = CHARACTER_META[name] || {};
        const aliases = meta.aliases || [name];
        const row = scores.get(name);

        for (const alias of aliases) {
            if (!alias) continue;
            const hits = countTextOccurrences(worldScene, alias);
            if (hits) {
                row.score += hits * 10;
                row.reasons.push('当前场景描述');
                break;
            }
        }
    }

    // 女主幕后镜头不能成为陈予哲“当前面对谁”的判断依据。
    if ((state.heroinePerspectiveMode || 'protagonist') === 'protagonist') {
        const messages = getRecentNarrativeMessages(4);

        messages.forEach((message, idx) => {
            const recencyWeight =
                [2, 4, 7, 12][Math.max(0, 4 - messages.length + idx)] ||
                (3 + idx * 2);
            const userBoost = message.isUser ? 1.15 : 1;

            for (const name of HEROINES) {
                const meta = CHARACTER_META[name] || {};
                const aliases = meta.aliases || [name];
                const row = scores.get(name);

                let localHits = 0;
                let lastIndex = -1;

                for (const alias of aliases) {
                    if (!alias) continue;
                    localHits += countTextOccurrences(message.text, alias);
                    lastIndex = Math.max(lastIndex, message.text.lastIndexOf(alias));
                }

                if (!localHits) continue;

                row.score += localHits * recencyWeight * userBoost;
                row.reasons.push(message.isUser ? '玩家最近输入' : '最近剧情');

                if (lastIndex >= 0 && message.text.length > 0) {
                    const positionRatio = lastIndex / message.text.length;
                    row.score += Math.round(positionRatio * recencyWeight * 0.7);
                }
            }
        });
    }

    const ranked = [...scores.values()]
        .filter(row => row.score > 0)
        .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'zh-CN'));

    if (!ranked.length) {
        return {
            name: '',
            confidence: 'none',
            label: '未识别到当前主要互动女角色',
            reason: '当前主线没有足够明确的女主互动信息',
            ranked: [],
        };
    }

    const top = ranked[0];
    const second = ranked[1];
    const inSceneCount = scenePeople.length;

    let confidence = 'low';
    if (inSceneCount === 1 && top.inScene) {
        confidence = 'high';
    } else if (top.score >= 115 && (!second || top.score - second.score >= 25)) {
        confidence = 'high';
    } else if (top.score >= 35 && (!second || top.score - second.score >= 10)) {
        confidence = 'medium';
    }

    const labels = {
        high: '高',
        medium: '中',
        low: '低',
        none: '无',
    };

    return {
        name: top.name,
        confidence,
        label: `${top.name} · 置信度${labels[confidence]}`,
        reason: [...new Set(top.reasons)].join(' · ') || '当前剧情',
        ranked,
    };
}

function getRelationshipAutopilotTarget() {
    if (state.relationshipAutopilotTargetMode === 'manual') {
        const name = HEROINES.includes(state.relationshipAutopilotCharacter)
            ? state.relationshipAutopilotCharacter
            : '';

        return {
            name,
            confidence: name ? 'manual' : 'none',
            label: name ? `${name} · 手动指定` : '尚未手动指定',
            reason: '手动指定',
            ranked: [],
        };
    }

    return detectRelationshipAutopilotTarget();
}

function getHeroineRelationFull(name) {
    const stat = getLatestStatData() || {};
    const rel = stat?.[`${name}关系`];

    if (!rel) return null;

    return {
        closeness: clamp100(rel.closeness ?? 0),
        trust: clamp100(rel.trust ?? 0),
        romance: clamp100(rel.romance ?? 0),
        stage: String(rel.relationship_stage ?? '陌生'),
        lineExchanged: !!rel.line_exchanged,
        notes: String(rel.relationship_notes ?? ''),
    };
}

function relationshipAutopilotDelta(before, after) {
    if (!before || !after) return null;

    return {
        closeness: Number(after.closeness || 0) - Number(before.closeness || 0),
        trust: Number(after.trust || 0) - Number(before.trust || 0),
        romance: Number(after.romance || 0) - Number(before.romance || 0),
        stageBefore: String(before.stage || '陌生'),
        stageAfter: String(after.stage || '陌生'),
    };
}

function formatSignedDelta(value) {
    const number = Number(value || 0);
    if (number > 0) return `+${number}`;
    return String(number);
}

function parseRelationshipAutopilotMarkerFromRecentMessages(target = '', limit = 3) {
    const context = ctx();
    const chat = Array.isArray(context?.chat) ? context.chat : [];
    const recent = chat.filter(message => !message?.is_user && !message?.is_system).slice(-Math.max(1, limit));
    const pattern = /<!--\s*HIBIYA_REL_AUTOPILOT_RESULT\s*:\s*(\{[\s\S]*?\})\s*-->/gi;

    for (let i = recent.length - 1; i >= 0; i -= 1) {
        const raw = getChatMessageText(recent[i]);
        if (!raw) continue;

        let match;
        let latest = null;
        while ((match = pattern.exec(raw)) !== null) {
            try {
                latest = JSON.parse(match[1]);
            } catch {
                latest = null;
            }
        }

        if (!latest) continue;
        if (target && String(latest.target || '') !== target) continue;

        return {
            status: latest.status === 'success' ? 'success' : 'failed',
            mode: latest.mode === 'decrease' ? 'decrease' : 'courtship',
            target: String(latest.target || target || ''),
            requestedIntensity: String(latest.requested_intensity || ''),
            actualIntensity: String(latest.actual_intensity || 'none'),
            contactType: String(latest.contact_type || 'none'),
            reason: String(latest.reason || '').slice(0, 180),
        };
    }

    return null;
}

function relationshipAutopilotIntensityRank(mode, value) {
    const positive = { none: 0, '轻微': 1, '明显': 2, '强力': 3 };
    const negative = { none: 0, '轻微': 1, '明显': 2, '严重': 3 };
    return (mode === 'decrease' ? negative : positive)[value] ?? 0;
}

function relationshipAutopilotResultText(result) {
    if (!result) return '最近结果：暂无';

    const modeLabel = result.mode === 'decrease' ? '自动降值' : '自动攻略';
    const requested = result.requestedIntensity || result.intensity || '';
    const actual = result.actualIntensity || '';
    const intensityText = requested
        ? ` · ${requested}${actual && actual !== requested ? `→实际${actual}` : ''}`
        : '';

    if (result.executionStatus === 'failed') {
        return `最近结果：${modeLabel} · ${result.target}${intensityText} · 未执行${result.executionReason ? `（${result.executionReason}）` : ''}`;
    }

    if (result.deltaUnavailable) {
        return `最近结果：${modeLabel} · ${result.target}${intensityText} · 已有效执行，MVU关系状态暂不可读（未据此虚构数值变化）`;
    }

    const delta = result.delta || {};
    const changed =
        Number(delta.closeness || 0) !== 0 ||
        Number(delta.trust || 0) !== 0 ||
        Number(delta.romance || 0) !== 0 ||
        String(delta.stageBefore || '') !== String(delta.stageAfter || '');

    if (!changed) {
        return `最近结果：${modeLabel} · ${result.target}${intensityText} · 已有效执行，MVU未判定数值变化`;
    }

    const stageText =
        String(delta.stageBefore || '') !== String(delta.stageAfter || '')
            ? ` · 阶段 ${delta.stageBefore}→${delta.stageAfter}`
            : '';

    return `最近结果：${modeLabel} · ${result.target}${intensityText} · 亲${formatSignedDelta(delta.closeness)} 信${formatSignedDelta(delta.trust)} 恋${formatSignedDelta(delta.romance)}${stageText}`;
}

function renderRelationshipAutopilotUi() {
    const modeSelect = document.getElementById('hibiya-rel-auto-target-mode');
    const charSelect = document.getElementById('hibiya-rel-auto-char');
    const positiveIntensitySelect = document.getElementById('hibiya-rel-auto-positive-intensity');
    const intensitySelect = document.getElementById('hibiya-rel-auto-negative-intensity');
    const targetEl = document.getElementById('hibiya-rel-auto-detected');
    const resultEl = document.getElementById('hibiya-rel-auto-result');
    const courtshipBtn = document.getElementById('hibiya-rel-auto-courtship');
    const decreaseBtn = document.getElementById('hibiya-rel-auto-decrease');

    if (modeSelect && document.activeElement !== modeSelect) {
        modeSelect.value =
            state.relationshipAutopilotTargetMode === 'manual' ? 'manual' : 'auto';
    }

    if (charSelect && document.activeElement !== charSelect) {
        charSelect.value =
            HEROINES.includes(state.relationshipAutopilotCharacter)
                ? state.relationshipAutopilotCharacter
                : HEROINES[0];
    }

    if (positiveIntensitySelect && document.activeElement !== positiveIntensitySelect) {
        positiveIntensitySelect.value =
            ['轻微', '明显', '强力'].includes(state.relationshipAutopilotPositiveIntensity)
                ? state.relationshipAutopilotPositiveIntensity
                : '明显';
    }

    if (intensitySelect && document.activeElement !== intensitySelect) {
        intensitySelect.value =
            ['轻微', '明显', '严重'].includes(state.relationshipAutopilotNegativeIntensity)
                ? state.relationshipAutopilotNegativeIntensity
                : '明显';
    }

    if (modeSelect) modeSelect.disabled = false;
    if (positiveIntensitySelect) positiveIntensitySelect.disabled = false;
    if (intensitySelect) intensitySelect.disabled = false;
    if (charSelect) {
        charSelect.disabled = state.relationshipAutopilotTargetMode !== 'manual';
    }

    const target = getRelationshipAutopilotTarget();

    if (targetEl) {
        if (target.name) {
            const rel = getHeroineRelationFull(target.name);
            const stage = rel?.stage || 'MVU待同步（仍可执行）';

            targetEl.textContent =
                `当前目标：${target.label} · ${stage}` +
                `${target.reason ? ` · ${target.reason}` : ''}`;

            targetEl.dataset.confidence = target.confidence;
        } else {
            targetEl.textContent = `当前目标：${target.label}`;
            targetEl.dataset.confidence = 'none';
        }
    }

    const pending = state.relationshipAutopilotPending;

    if (resultEl) {
        resultEl.textContent = pending
            ? `执行中：${pending.mode === 'decrease' ? '自动降值' : '自动攻略'} · ${pending.target} · ${pending.intensity || '明显'} · 单次行为`
            : relationshipAutopilotResultText(state.relationshipAutopilotLastResult);

        resultEl.dataset.pending = pending ? 'true' : 'false';
    }

    const autoConfidenceBlocked =
        state.relationshipAutopilotTargetMode !== 'manual' &&
        !['high', 'medium'].includes(target.confidence);

    const disabled = !target.name || !!pending || autoConfidenceBlocked;

    if (courtshipBtn) courtshipBtn.disabled = disabled;
    if (decreaseBtn) decreaseBtn.disabled = disabled;
}

function latestVisibleTurnReferencesCharacter(target) {
    const turn = getLatestVisibleNarrativeTurn();
    if (!turn?.text || !target) return false;
    const meta = CHARACTER_META[target] || {};
    const aliases = meta.aliases || [target];
    return aliases.some(alias => alias && turn.text.includes(alias));
}

function buildRelationshipAutopilotCommonLines(target, rel) {
    const inScene =
        findCurrentSceneCharacters().some(person => person.name === target);
    const latestTurn = getLatestVisibleNarrativeTurn();
    const latestIsUser = !!latestTurn?.isUser;
    const latestUserReferencesTarget = latestIsUser && latestVisibleTurnReferencesCharacter(target);

    const relationText = rel
        ? `当前关系：亲近${rel.closeness} / 信任${rel.trust} / 恋爱情感${rel.romance} / 客观阶段=${rel.stage || '陌生'}。`
        : '当前MVU关系状态暂不可读。绝对不得把这理解成0/0/0或“陌生”；请依据主线已经发生的事实、人物档案与当前互动判断关系边界，并避免越级。';

    const contactText = rel
        ? (rel.lineExchanged ? '双方已经交换私人LINE。' : '双方当前没有已确认交换私人LINE。')
        : 'LINE交换状态暂不可由MVU确认；除非主线正文已经明确交换过，否则不得凭空假定存在私人联系方式。';

    return [
        `目标角色：${target}。`,
        relationText,
        `当前主线物理在场：${inScene ? '是' : '否'}。${contactText}`,
        latestIsUser
            ? `当前聊天最后一条是玩家刚刚输入的新行动/对白${latestUserReferencesTarget ? `，且明确涉及${target}` : ''}。这条玩家输入是本轮真正起点，禁止回退到更早AI正文重新判断场景。`
            : '当前聊天最后一条是AI正文，本轮从其最后一个已完成动作/对白之后继续。',
        '- 这是玩家对“陈予哲单次有效关系行为”的明确代理授权。不是普通的一轮生成偏好：本次必须真正完成一个以目标女主为对象、能够被她实际接收到的关系行为，随后立即恢复原主角控制规则。',
        '- 只要目标女主在本轮开始时仍处于当前场景，或最新玩家输入正在直接对她说话/行动，本次就禁止用“她已经离场”“没有新接触”“本轮不适合执行”直接判failed。必须先让陈予哲完成至少一个符合当前关系阶段的有效正向/负向行为，再允许NPC按人物逻辑离开。',
        '- 不得通过“先让目标女主转身离开/下楼/结束对话，然后声称没有接触”来规避自动驾驶任务。目标女主是否可接触，以本轮生成开始时的聊天最末端事实判断，而不是由模型先写一个离场动作以后再反向判定。',
        '- 一个有效关系行为可以包含：一个主要行动 + 与该行动直接相连的一段自然对白 + 必要的一两次短跟进。不得扩写成连续多场约会、整晚行动链或自动跑完整条攻略线。',
        '- 仅仅想到目标、在旁白里计划以后接触、继续无关课堂/训练/通勤、路过目标可能出现的地点、等待随机偶遇，都不算执行成功。',
        '- 必须严格保持陈予哲已经确定的人格与说话风格：温柔、冷静、外冷内热、闷骚、高情商、会说话但不油腻；不要为了效率突然变成情圣、霸总、恶人或完全不同的人。',
        '- 必须读取并服从目标女主的人物档案、当前关系阶段、最近实际互动、当前位置、在场人物、时间、环境与她已经公开表现出的状态。不同女主必须使用不同策略，不得套用“夸漂亮/摸头/强行暧昧”的万能模板。',
        '- 只能使用陈予哲本人通过主线实际知道的信息。严禁利用女主上帝视角中看到的私人内心、秘密情绪、未发送消息、离屏行动或其他陈予哲尚未知晓的信息来精准攻略或伤害她。',
        '- 如果目标在“本轮开始时”确实不在当前场景：先检查聊天最末端（包括最新玩家输入）是否已经建立新的接触尝试。若玩家刚刚叫住她、对她说话、追上她或明确开始与她互动，必须先承接这个最新动作，不能仍拿更早AI正文里的离场当作当前状态。只有在聊天最末端也确认她确实不在场、且玩家没有建立新接触时，才选择立即合理追上、使用已有联系方式、明确推进到稍后的再次接触，或最终判定无法执行。',
        '- 若双方已经认识：优先使用双方真实拥有的联系渠道；没有联系渠道时，只有陈予哲依据自己已知的公开日程/学校活动/社团安排存在合理主动寻找路径，才允许压缩无选择价值的过渡时间去找她。禁止瞬移、强造偶遇、凭空获得联系方式、凭空知道私人位置。',
        '- 若双方尚未认识：导演可以利用世界中本来就存在的自然结构性交集建立“第一次接触”，例如同班、共同课程、学生会、篮球部/经理、公开校园活动等；但陈予哲本人在被正式介绍前不得凭空知道目标姓名、私人位置或“自己要找的就是她”。初遇必须由真实共同场景自然产生，而不是让主角像读了角色卡一样精准寻人。',
        '- 第一次接触时，请把请求强度限制在“陌生/初识阶段允许的最高实际行为强度”。即使玩家选择强力，也只能做一次有分量、容易留下深刻好印象的合理初遇；不能因此越级暧昧、告白或产生夸张数值。',
        '- failed只能作为最后兜底：仅当“本轮生成开始时”的聊天最末端已经确认目标不在场，并且没有已有联系方式、合理追上路径、公开结构性交集，也没有玩家刚刚建立的接触动作时才能使用。只要目标当前在场、正在与陈予哲对话，或玩家刚刚对她采取了行动，就不得failed。',
        '- 不得直接编辑、宣布或保证任何MVU数值变化。按钮只负责生成行为；closeness/trust/romance/relationship_stage仍必须由本次真实发生的行为、目标女主真实反应以及原MVU规则分别结算。',
        '- 数值变化幅度必须由“实际发生的行为强度”决定，而不是由玩家选择的强度按钮直接决定。如果请求强力但正文最终只完成了一个轻微行为，MVU只能按轻微行为结算；不得因为按钮写着“强力”就放大加分。自动降值同理。',
        '- 本次自动驾驶的“必须有效执行”低于上一幕终点连续性：不能为了达成有效行为而复位人物、撤销离场、重复刚刚说过的对白或静默重置时间地点。必要时应明确追上/联系/转场后重新接触，或者诚实failed。',
        '- 若按钮是在目标女主已经出现在最近一条AI正文之后触发，必须把那整条AI正文视为已经完成的历史。本轮只从其最后一个动作/对白之后继续，绝对禁止把上一条用户输入重新回答一遍、复刻刚才的对话、再次执行同一段初始反应或重复同一个关系行为。',
        '- 正文不得出现“攻略”“降值”“三项数值”“MVU”“自动驾驶”“按钮”“最佳策略”等后台词。',
        '- 本次回复末尾必须额外输出一次HTML隐藏执行标记，且正文不可解释该标记：<!--HIBIYA_REL_AUTOPILOT_RESULT:{"status":"success或failed","mode":"courtship或decrease","target":"目标角色名","requested_intensity":"轻微/明显/强力/严重","actual_intensity":"none/轻微/明显/强力/严重","contact_type":"direct/message/search/none","reason":"一句极短原因"}-->。',
        '- 只有目标女主已经实际接收到陈予哲本次行为/对白/消息时status才能写success。只是“决定去找她”但尚未见到、只是准备发消息但尚未发出、只是想到她，都必须写failed或继续推进到真正接触完成后再结束。',
        '- actual_intensity必须诚实描述正文里真正完成的行为强度；不得为了匹配玩家选择而虚报。该字段用于前端检查和MVU幅度校准。',
    ];
}

function buildRelationshipAutopilotInstruction(mode, target, intensity = '明显') {
    const rel = getHeroineRelationFull(target);
    const common = buildRelationshipAutopilotCommonLines(target, rel);

    if (mode === 'decrease') {
        const intensityMap = {
            '轻微': [
                '- 请求负向行为强度：轻微。生成一个低破坏、可自然修复的小失分点，例如轻度敷衍、没接住对方情绪、轻微失礼或让她短暂不舒服。',
                '- 行为本身必须真的只有轻微级；若角色并未在意，MVU可以0变化。',
            ],
            '明显': [
                '- 请求负向行为强度：明显。生成一个足以让该角色真正产生反感、失望或降低可靠感/亲近感/恋爱期待的单次行为，例如较明显的冷处理、忽视、失约、敷衍或不合适表达。',
                '- 不能只写一个几乎无影响的小失误然后把它当“明显”结算。若正文实际只达到轻微级，actual_intensity必须写轻微，MVU也只按轻微级处理。',
            ],
            '严重': [
                '- 请求负向行为强度：严重。允许生成会造成明显且可能持续的关系伤害的单次行为，例如对重要承诺明显不负责、在关键脆弱时刻冷酷否定、明显利用对方信任或真正伤感情的选择。',
                '- 即使严重，也禁止暴力、威胁、跟踪、强迫、性骚扰、恶意公开隐私、歧视、故意制造危险、人格羞辱或与陈予哲基本人格完全断裂的极端恶行。',
                '- 如果当前情境和陈予哲人格无法合理承载“严重”级行为，宁可降低实际强度并在actual_intensity中诚实标注，也不要强行人格崩坏。',
            ],
        };

        return [
            '【关系自动驾驶｜自动降值｜单次有效行为】',
            ...common,
            `玩家请求强度：${intensity}。`,
            ...(intensityMap[intensity] || intensityMap['明显']),
            '- 目标是：在人物一致性与当前世界逻辑允许范围内，选择最可能真实降低目标角色关系质量的一个有效行为。分别考虑亲近、信任、恋爱情感，不要求三项同时下降。',
            '- 必须让目标女主按照她自己的人格真实反应。不要为了完成降值任务强制她生气、哭泣或扣分；如果她按人物设定并不在意，则允许某些维度不变。',
            '- 数值幅度判定顺序必须是：先看正文里实际做了什么 → 再判断目标女主真实受到多大影响 → 最后决定三维变化。绝对不能从“玩家选了明显/严重”反推应该扣多少。',
            '- 不得通过无缘无故自爆秘密、主动承认后台信息或制造此前不存在的重大罪行来降值。',
            '- 该一次性授权只覆盖本次所需的这一个负向行为。行为完成后，不得继续替陈予哲追加第二次伤害或主动扩大冲突。',
        ].join('\n');
    }

    const positiveMap = {
        '轻微': [
            '- 请求正向行为强度：轻微。选择低风险、低侵入、符合当前关系阶段的小幅促进，例如自然接话、具体的小帮助、记住细节、顺势延长一点互动或轻微表达关心。',
            '- 不要为了证明按钮有效硬造特殊感；普通帮助如果只是普通帮助，romance可以完全不变。',
        ],
        '明显': [
            '- 请求正向行为强度：明显。选择一个让目标女主能够清楚感受到陈予哲的可靠、在意、理解或主动性的有分量行为；应比普通顺手帮忙更有关系价值，但仍符合当前阶段和人物边界。',
            '- 不能只写“帮她捡了东西/递瓶水”这种轻微行为却把它当明显攻略。若实际只做到轻微级，actual_intensity必须写轻微，MVU也只按轻微级结算。',
        ],
        '强力': [
            '- 请求正向行为强度：强力。选择当前关系阶段、人物性格和场景允许范围内最积极、最有个人投入、最能推动关系的一次行为；可以是重要支持、明确而不越界的专属在意、主动创造高价值二人相处或更直接的情感表达。',
            '- “强力”不等于越级告白、不等于强行肢体接触、不等于直接进入恋爱关系。它表示在当前阶段边界内做到真正有分量，而不是把轻微帮助的数值硬放大。',
            '- 如果当前场景和关系基础不足以合理产生强力级行为，必须选择仍合理的最高实际强度并在actual_intensity中诚实标注；不得为了匹配强力选项而破坏人设或关系阶段。',
        ],
    };

    return [
        '【关系自动驾驶｜自动攻略｜单次有效行为】',
        ...common,
        `玩家请求强度：${intensity}。`,
        ...(positiveMap[intensity] || positiveMap['明显']),
        '- 目标是：在当前情境下选择最有可能自然促进目标角色关系的一个有效行为。优先寻找既符合她的人格、又能真正增加相处舒适、可靠感、特殊在意或恋爱张力的行为，而不是机械说情话。',
        '- 可以优先选择同时对多个关系维度有真实帮助的行为，但绝对不要求亲近、信任、恋爱情感三项必须一起增加。没有恋爱依据时，宁可只提升亲近或信任，也不要硬造心动。',
        '- 关系阶段限制必须生效：关系浅时以留下好印象、正常交流、可靠帮助、记住需求、适度主动为主；朋友阶段可以增加私人相处、主动关心和二人邀请；特殊关系/暧昧后才允许更明显的专属感和恋爱试探。',
        '- “自动攻略”不等于替陈予哲永久定义自己的恋爱情感。除非此前玩家已经明确建立陈予哲对该角色的恋爱意图，并且当前场景本来就自然走到该决定点，否则不得凭按钮自动表白、接受/拒绝表白、确认恋爱关系、亲吻、作重大恋爱承诺或擅自宣布“我喜欢她”。',
        '- 如果目标女主此刻正在等待陈予哲回应，优先直接回应眼前内容；行为强度应体现在回应的投入、内容和后续行动上，而不是突然切到无关的大事件。',
        '- 数值幅度仍按正文事实结算，但当前采用轻松动漫恋爱模式：只要女主确实表现出更愿意相处、依赖、安心或少女式特殊反应，就应给予对应的小幅关系反馈，不要因为事件只是日常而保守判0。请求“强力”本身仍不是加分证据。',
        '- 该一次性授权只覆盖本次这一个正向关系行为。完成以后，应在自然位置继续世界反应或停下，把后续重要选择重新交还玩家。',
    ].join('\n');
}

function relationshipAutopilotHistorySource() {
    const pending = state.relationshipAutopilotPending;
    if (!pending) return '自然剧情';

    return `${pending.mode === 'decrease' ? '自动降值' : '自动攻略'}·${pending.target}`;
}

async function runRelationshipAutopilot(mode) {
    if (oneShotArmed) {
        notify('上一项一次性导演命令仍在等待完成，不能同时启动关系自动驾驶。', 'warning');
        return false;
    }
    if (state.sceneClosing) {
        notify('当前持续场景正在收束，请等本轮结束后再启动关系自动驾驶。', 'warning');
        return false;
    }
    if (state.relationshipAutopilotPending) {
        notify('上一轮关系自动驾驶仍在等待结算。', 'warning');
        return false;
    }

    const targetInfo = getRelationshipAutopilotTarget();
    const target = targetInfo.name;

    if (!HEROINES.includes(target)) {
        notify('没有可靠识别到目标女角色。请切换为“手动指定”后选择目标。', 'warning');
        return false;
    }

    if (
        state.relationshipAutopilotTargetMode !== 'manual' &&
        !['high', 'medium'].includes(targetInfo.confidence)
    ) {
        notify(`当前只低置信度识别到${target}。为避免攻略错人，请改为“手动指定”确认目标。`, 'warning');
        return false;
    }

    if (blockIfPersistentSceneWouldBeAbandoned(target)) {
        notify(`当前有持续场景正在锁定，而${target}不在该主线场景中。为避免自动攻略/降值强行跳场，请先结束当前持续场景，或等${target}自然进入当前场景后再执行。`, 'warning');
        return false;
    }

    const rel = getHeroineRelationFull(target);
    if (!rel) {
        notify(`暂时读取不到${target}的MVU关系状态，但不会阻止自动驾驶。将按当前正文与人物档案执行，数值结算等待MVU同步。`, 'warning');
    }

    const intensity = mode === 'decrease'
        ? (state.relationshipAutopilotNegativeIntensity || '明显')
        : (state.relationshipAutopilotPositiveIntensity || '明显');

    if (mode === 'decrease' && intensity === '严重') {
        const ok = window.confirm(
            `严重自动降值可能让${target}产生长期关系损伤，甚至触发关系阶段倒退。\n\n仍然只执行一轮，并且不会直接改数值。\n\n确定继续吗？`
        );

        if (!ok) return false;
    }

    // 自动驾驶永远从陈予哲主线执行，防止把女主幕后信息带进代理决策。
    if (state.heroinePerspectiveMode !== 'protagonist') {
        await clearOneShotPrompt();
        await saveHeroinePerspective('protagonist', '');
    }

    state.relationshipAutopilotPending = {
        mode: mode === 'decrease' ? 'decrease' : 'courtship',
        target,
        intensity,
        before: rel ? {
            closeness: rel.closeness,
            trust: rel.trust,
            romance: rel.romance,
            stage: rel.stage,
        } : null,
        beforeReadable: !!rel,
        startedAt: Date.now(),
    };

    await saveStateToMetadata();
    renderRelationshipAutopilotUi();

    const instruction =
        buildRelationshipAutopilotInstruction(mode, target, intensity);

    const armed = await executeOneShot(instruction, true, { source: 'relationshipAutopilot' });

    if (!armed) {
        state.relationshipAutopilotPending = null;
        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
        return false;
    }

    notify(
        `${mode === 'decrease' ? '自动降值' : '自动攻略'}已授权：${target} · ${intensity} · 单次有效行为。`,
        'success'
    );

    return true;
}

async function finalizeRelationshipAutopilotResult(force = false) {
    const pending = state.relationshipAutopilotPending;

    if (!pending || !HEROINES.includes(pending.target)) return false;

    const marker = parseRelationshipAutopilotMarkerFromRecentMessages(pending.target, 3);

    if (marker?.status === 'failed') {
        state.relationshipAutopilotLastResult = {
            mode: pending.mode,
            target: pending.target,
            intensity: pending.intensity || '',
            requestedIntensity: marker.requestedIntensity || pending.intensity || '',
            actualIntensity: marker.actualIntensity || 'none',
            executionStatus: 'failed',
            executionReason: marker.reason || '没有形成目标可接收到的有效关系行为',
            contactType: marker.contactType || 'none',
            before: cloneData(pending.before || {}),
            after: cloneData(pending.before || {}),
            delta: {
                closeness: 0,
                trust: 0,
                romance: 0,
                stageBefore: String(pending?.before?.stage || '未知'),
                stageAfter: String(pending?.before?.stage || '未知'),
            },
            finishedAt: Date.now(),
        };

        state.relationshipAutopilotPending = null;
        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
        notify(`${pending.mode === 'decrease' ? '自动降值' : '自动攻略'}未执行：${pending.target} · ${state.relationshipAutopilotLastResult.executionReason}`, 'warning');
        return true;
    }

    // 没有成功标记时，不把普通生成误判为关系自动驾驶已经完成。
    if (!marker && !force) return false;

    const after = getHeroineRelationFull(pending.target);
    const before = pending.before || null;

    // v3.7.2：MVU暂时不可读不再卡死自动驾驶。隐藏执行标记确认成功后，
    // 先承认“行为已有效执行”，但绝不伪造关系数值；等MVU之后恢复时再由正常规则继续。
    if (marker?.status === 'success' && (!before || !after)) {
        const requestedIntensity = marker.requestedIntensity || pending.intensity || '';
        const actualIntensity = marker.actualIntensity || requestedIntensity || '';

        state.relationshipAutopilotLastResult = {
            mode: pending.mode,
            target: pending.target,
            intensity: pending.intensity || '',
            requestedIntensity,
            actualIntensity,
            executionStatus: 'success',
            executionReason: marker.reason || '',
            contactType: marker.contactType || '',
            before: cloneData(before || {}),
            after: cloneData(after || {}),
            delta: null,
            deltaUnavailable: true,
            finishedAt: Date.now(),
        };

        state.relationshipAutopilotPending = null;
        await saveStateToMetadata();
        renderRelationshipAutopilotUi();

        const label = pending.mode === 'decrease' ? '自动降值' : '自动攻略';
        const downgraded = relationshipAutopilotIntensityRank(pending.mode, actualIntensity) < relationshipAutopilotIntensityRank(pending.mode, requestedIntensity);
        const intensityNote = downgraded ? ` · 请求${requestedIntensity}/实际${actualIntensity}` : ` · ${actualIntensity || requestedIntensity}`;
        notify(`${label}已有效执行：${pending.target}${intensityNote}。当前MVU关系状态暂不可读，因此未虚构数值变化。`, 'success');
        return true;
    }

    if (!after && !force) return false;
    if (!after && force) {
        // 没有成功标记时仍按原逻辑判未确认；有成功标记的情况已在上方处理。
        return false;
    }

    const delta = relationshipAutopilotDelta(before || {}, after);
    const changed =
        Number(delta?.closeness || 0) !== 0 ||
        Number(delta?.trust || 0) !== 0 ||
        Number(delta?.romance || 0) !== 0 ||
        String(delta?.stageBefore || '') !== String(delta?.stageAfter || '');

    if (!marker && force) {
        // 旧模型/未遵守隐藏标记时，不再用“生成结束”自动当成功。
        state.relationshipAutopilotLastResult = {
            mode: pending.mode,
            target: pending.target,
            intensity: pending.intensity || '',
            requestedIntensity: pending.intensity || '',
            actualIntensity: 'none',
            executionStatus: 'failed',
            executionReason: '本轮没有返回有效执行标记，未确认目标真正收到关系行为',
            contactType: 'none',
            before: cloneData(before),
            after: cloneData(before),
            delta: {
                closeness: 0,
                trust: 0,
                romance: 0,
                stageBefore: String(before.stage || '陌生'),
                stageAfter: String(before.stage || '陌生'),
            },
            finishedAt: Date.now(),
        };
        state.relationshipAutopilotPending = null;
        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
        notify(`${pending.mode === 'decrease' ? '自动降值' : '自动攻略'}未确认有效执行：${pending.target}`, 'warning');
        return true;
    }

    if (!changed && !force) return false;

    const requestedIntensity = marker?.requestedIntensity || pending.intensity || '';
    const actualIntensity = marker?.actualIntensity || requestedIntensity || '';

    state.relationshipAutopilotLastResult = {
        mode: pending.mode,
        target: pending.target,
        intensity: pending.intensity || '',
        requestedIntensity,
        actualIntensity,
        executionStatus: 'success',
        executionReason: marker?.reason || '',
        contactType: marker?.contactType || '',
        before: cloneData(before),
        after: {
            closeness: after.closeness,
            trust: after.trust,
            romance: after.romance,
            stage: after.stage,
        },
        delta,
        finishedAt: Date.now(),
    };

    state.relationshipAutopilotPending = null;
    await saveStateToMetadata();
    renderRelationshipAutopilotUi();

    const label = pending.mode === 'decrease' ? '自动降值' : '自动攻略';
    const downgraded = relationshipAutopilotIntensityRank(pending.mode, actualIntensity) < relationshipAutopilotIntensityRank(pending.mode, requestedIntensity);
    const intensityNote = downgraded ? ` · 请求${requestedIntensity}/实际${actualIntensity}` : ` · ${actualIntensity || requestedIntensity}`;

    if (changed) {
        notify(
            `${label}结算：${pending.target}${intensityNote} · 亲${formatSignedDelta(delta.closeness)} / 信${formatSignedDelta(delta.trust)} / 恋${formatSignedDelta(delta.romance)}`,
            'success'
        );
    } else {
        notify(
            `${label}已有效执行：${pending.target}${intensityNote}，但MVU没有判定关系数值变化。`,
            'info'
        );
    }

    return true;
}

function scheduleRelationshipAutopilotFinalize() {
    if (!state.relationshipAutopilotPending) return;

    [800, 1800, 3200].forEach(delay => {
        setTimeout(() => finalizeRelationshipAutopilotResult(false), delay);
    });

    // 给MVU更新留更充分时间；最终依据隐藏执行标记收束，未确认有效行为不再误判为成功。
    setTimeout(() => finalizeRelationshipAutopilotResult(true), 5600);
}

async function clearRelationshipAutopilotPending(reason = '') {
    if (!state.relationshipAutopilotPending) return false;

    state.relationshipAutopilotPending = null;
    await saveStateToMetadata();
    renderRelationshipAutopilotUi();

    if (reason) notify(reason, 'info');
    return true;
}

function renderStateToUi() {
    const setValue = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value;
    };

    setValue('hibiya-pacing', state.pacing);
    setValue('hibiya-route', state.route);
    setValue('hibiya-route-strength', state.routeStrength);
    setValue('hibiya-story-focus', state.storyFocus);
    setValue('hibiya-player-agency', state.playerAgency || '自然代行');
    setValue('hibiya-dialogue-density', state.dialogueDensity || '丰满');
    setValue('hibiya-narration-density', state.narrationDensity || '标准');
    setValue('hibiya-npc-spotlight', state.npcSpotlight || '正常');

    const routeSummary = state.route === '自动'
        ? '自动攻略'
        : `${state.route}·${state.routeStrength}`;

    renderHeroinePerspectiveUi();
    renderRelationshipAutopilotUi();

    const summary = document.getElementById('hibiya-director-summary');
    if (summary) {
        const perspectiveSummary = state.heroinePerspectiveMode === 'protagonist'
            ? '陈视角'
            : `${state.heroinePerspectiveCharacter || '女主'}·${state.heroinePerspectiveMode === 'control' ? '控制' : '观察'}`;
        summary.textContent =
            `${perspectiveSummary} · ${state.pacing} · ${state.playerAgency || '自然代行'} · 对白${state.dialogueDensity || '丰满'} · NPC${state.npcSpotlight || '正常'}`;
    }

    const persistentState = document.getElementById('hibiya-persistent-state');
    if (persistentState) {
        persistentState.textContent =
            `当前：${state.pacing} · ${state.playerAgency || '自然代行'} · 对白${state.dialogueDensity || '丰满'} · 叙事${state.narrationDensity || '标准'} · NPC${state.npcSpotlight || '正常'} · ${routeSummary} · ${state.storyFocus}`;
    }

    renderSceneGoalState();
    renderTimeEnvironmentSummary();
    renderTodoPage();
}

function updateRelationStageUi() {
    const stageEl = document.getElementById('hibiya-rel-stage');
    const cEl = document.getElementById('hibiya-rel-closeness');
    const tEl = document.getElementById('hibiya-rel-trust');
    const rEl = document.getElementById('hibiya-rel-romance');
    const rangeEl = document.getElementById('hibiya-rel-range-info');
    const intensityEl = document.getElementById('hibiya-rel-intensity-info');
    const balanceEl = document.getElementById('hibiya-rel-balance-warning');

    if (!stageEl || !cEl || !tEl || !rEl) return;

    const stage = stageEl.value || '陌生';
    const c = clamp100(cEl.value);
    const t = clamp100(tEl.value);
    const r = clamp100(rEl.value);

    if (rangeEl) rangeEl.textContent = `阶段参考区间：${relationRangeText(stage)}`;

    const texture = buildRelationshipTexture(stage, c, t, r);
    if (intensityEl) intensityEl.textContent = `当前：${texture.summary} · 亲近${c} / 信任${t} / 恋爱${r}`;
    if (balanceEl) {
        const balance = analyzeRelationshipBalance(c, t, r);
        balanceEl.textContent = `${balance.label}：${balance.text}`;
        balanceEl.dataset.level = balance.level;
    }
}

function applyStageDefaultsToEditor(stage) {
    const cfg = getStageConfig(stage);
    document.getElementById('hibiya-rel-closeness').value = cfg.defaults.closeness;
    document.getElementById('hibiya-rel-trust').value = cfg.defaults.trust;
    document.getElementById('hibiya-rel-romance').value = cfg.defaults.romance;
    relationEditorDirty = true;
    updateRelationStageUi();
}

function inferStageFromEditorValues() {
    const c = clamp100(document.getElementById('hibiya-rel-closeness')?.value);
    const t = clamp100(document.getElementById('hibiya-rel-trust')?.value);
    const r = clamp100(document.getElementById('hibiya-rel-romance')?.value);
    const inferred = inferRelationshipStage(c, t, r);
    const stageEl = document.getElementById('hibiya-rel-stage');
    if (stageEl && stageEl.value !== inferred) stageEl.value = inferred;
    relationEditorDirty = true;
    updateRelationStageUi();
}

function getCurrentEditorRelation() {
    const name=document.getElementById('hibiya-rel-char')?.value; if(!name) return null;
    return {name, closeness:clamp100(document.getElementById('hibiya-rel-closeness')?.value), trust:clamp100(document.getElementById('hibiya-rel-trust')?.value), romance:clamp100(document.getElementById('hibiya-rel-romance')?.value), stage:document.getElementById('hibiya-rel-stage')?.value||'陌生'};
}
function getCurrentMvuRelation(name){const stat=getLatestStatData(); const rel=stat?.[`${name}关系`]; if(!rel)return null; return {closeness:clamp100(rel.closeness??0),trust:clamp100(rel.trust??0),romance:clamp100(rel.romance??0),stage:rel.relationship_stage??'陌生'};}
async function ensureRelationshipSnapshot(name){state.relationshipSnapshots=state.relationshipSnapshots||{}; if(!state.relationshipSnapshots[name]){const cur=getCurrentMvuRelation(name); if(!cur)return false; state.relationshipSnapshots[name]={...cur,savedAt:new Date().toISOString()}; await saveStateToMetadata();} return true;}
async function writeRelationToMvu(name,rel){return await updateMvu({[`${name}关系.closeness`]:rel.closeness,[`${name}关系.trust`]:rel.trust,[`${name}关系.romance`]:rel.romance,[`${name}关系.relationship_stage`]:rel.stage});}
async function applyManualRelation({lock}){if(state.relationshipAutopilotPending){notify('关系自动驾驶正在等待结算，先不要同时手动改关系值。','warning');return false;} const rel=getCurrentEditorRelation(); if(!rel)return false; await ensureRelationshipHistoryBaseline(); if(!await ensureRelationshipSnapshot(rel.name)){notify('无法读取当前关系，因此没有建立修改前快照。','error');return false;} if(!await writeRelationToMvu(rel.name,rel))return false; state.relationshipOverrides=state.relationshipOverrides||{}; if(lock)state.relationshipOverrides[rel.name]={closeness:rel.closeness,trust:rel.trust,romance:rel.romance,stage:rel.stage}; else delete state.relationshipOverrides[rel.name]; await captureRelationshipChanges(lock?'导演手动锁定':'导演手动调整'); await saveStateToMetadata(); await applyPersistentPrompt(); relationEditorDirty=false; renderRelationEditor(true); renderRelationshipOverrideState(); renderCurrentStatus(); notify(lock?`${rel.name}已应用修改并锁定。后续自然更新会固定在当前值，直到解除锁定。`:`${rel.name}已应用修改，并从当前值继续自然发展。修改前快照已保留。`,'success'); return true;}
async function continueNaturalFromCurrent(name){if(state.relationshipAutopilotPending){notify('关系自动驾驶正在等待结算，暂时不能切换关系锁定状态。','warning');return;} if(!name)return; if(state.relationshipOverrides?.[name]){delete state.relationshipOverrides[name]; await saveStateToMetadata(); await applyPersistentPrompt(); renderRelationshipOverrideState(); notify(`${name}已解除锁定。当前关系值保持不变，后续从这里继续自然发展。`,'success');}else notify(`${name}当前没有锁定，本来就在自然发展。`,'info');}
async function restoreRelationshipSnapshot(name){if(state.relationshipAutopilotPending){notify('关系自动驾驶正在等待结算，暂时不能恢复关系快照。','warning');return;} const snap=state.relationshipSnapshots?.[name]; if(!snap){notify(`${name}没有可恢复的手动修改前快照。`,'warning');return;} await ensureRelationshipHistoryBaseline(); if(!await writeRelationToMvu(name,{closeness:snap.closeness,trust:snap.trust,romance:snap.romance,stage:snap.stage}))return; if(state.relationshipOverrides?.[name])delete state.relationshipOverrides[name]; delete state.relationshipSnapshots[name]; await captureRelationshipChanges('恢复修改前关系'); await saveStateToMetadata(); await applyPersistentPrompt(); relationEditorDirty=false; renderRelationEditor(true); renderRelationshipOverrideState(); renderCurrentStatus(); notify(`${name}已恢复到首次手动修改前：${snap.closeness}/${snap.trust}/${snap.romance}/${snap.stage}。`,'success');}
async function acceptCurrentAndClearSnapshot(name){if(!name)return; if(state.relationshipSnapshots?.[name]){delete state.relationshipSnapshots[name]; await saveStateToMetadata(); renderRelationshipOverrideState(); notify(`${name}当前关系已接受为新的自然起点，修改前快照已清除。`,'success');}else notify(`${name}当前没有待处理的修改前快照。`,'info');}

function renderRelationshipOverrideState() {
    const name=document.getElementById('hibiya-rel-char')?.value, el=document.getElementById('hibiya-rel-override-state'); if(!name||!el)return;
    const locked=state.relationshipOverrides?.[name], snap=state.relationshipSnapshots?.[name];
    if(locked){el.textContent=`当前：手动锁定 · ${locked.stage} / 亲近${locked.closeness} / 信任${locked.trust} / 恋爱${locked.romance}`+(snap?` · 可恢复修改前快照 ${snap.closeness}/${snap.trust}/${snap.romance}/${snap.stage}`:''); el.classList.add('is-active'); el.classList.remove('is-snapshot'); return;}
    if(snap){el.textContent=`当前：自然发展（手动推进后） · 修改前快照仍保留：${snap.closeness}/${snap.trust}/${snap.romance}/${snap.stage}`; el.classList.remove('is-active'); el.classList.add('is-snapshot'); return;}
    el.textContent='当前：自然发展 · 没有手动锁定或待恢复快照'; el.classList.remove('is-active','is-snapshot');
}

function renderRelationEditor(force = false) {
    // 用户正在手动编辑时，不允许自动刷新覆盖输入内容。
    if (relationEditorDirty && !force) return;

    const stat = getLatestStatData();
    const name = document.getElementById('hibiya-rel-char')?.value;
    if (!name) return;

    const g = stat?.[`${name}关系`] ?? {};

    document.getElementById('hibiya-rel-closeness').value = Number(g.closeness ?? 0);
    document.getElementById('hibiya-rel-trust').value = Number(g.trust ?? 0);
    document.getElementById('hibiya-rel-romance').value = Number(g.romance ?? 0);
    document.getElementById('hibiya-rel-stage').value = g.relationship_stage ?? '陌生';

    relationEditorDirty = false;
    renderRelationshipOverrideState();
    updateRelationStageUi();
}

function bindUi() {
    document.getElementById('hibiya-close')?.addEventListener('click', () => setPanelOpen(false));

    document.querySelectorAll('#hibiya-director-root .hibiya-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            document.querySelectorAll('#hibiya-director-root .hibiya-tab').forEach(x => x.classList.toggle('is-active', x === btn));
            document.querySelectorAll('#hibiya-director-root .hibiya-tab-page').forEach(p => p.classList.toggle('is-active', p.dataset.page === tab));

            if (tab === 'current') renderCurrentStatus();
            if (tab === 'status') renderWorldStatus();
            if (tab === 'basketball') renderBasketballControl(false);

            // 若用户已经在编辑，不要因为切回导演 Tab 又把输入覆盖掉。
            if (tab === 'director') {
                renderHeroinePerspectiveUi();
                renderRelationEditor(false);
            }
        });
    });

    [
        'hibiya-edit-match-period',
        'hibiya-edit-match-clock',
        'hibiya-edit-hibiya-score',
        'hibiya-edit-opponent-score',
        'hibiya-edit-player-points',
        'hibiya-edit-player-rebounds',
        'hibiya-edit-player-assists',
        'hibiya-edit-player-steals',
        'hibiya-edit-player-blocks',
        'hibiya-edit-player-turnovers',
        'hibiya-edit-player-fouls',
        'hibiya-edit-player-stamina',
    ].forEach(id => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => { basketballDataDirty = true; });
        el?.addEventListener('change', () => { basketballDataDirty = true; });
    });

    [
        'hibiya-edit-competition-select',
        'hibiya-edit-competition-custom',
        'hibiya-edit-round-select',
        'hibiya-edit-round-custom',
        'hibiya-edit-opponent-select',
        'hibiya-edit-opponent-custom',
        'hibiya-edit-date-mode',
        'hibiya-edit-next-match-date',
        'hibiya-edit-time-mode',
        'hibiya-edit-next-match-time',
        'hibiya-edit-tournament-status',
    ].forEach(id => {
        const el = document.getElementById(id);

        el?.addEventListener('input', () => {
            basketballTournamentDirty = true;
            syncTournamentEditorConditionalUi();
        });

        el?.addEventListener('change', () => {
            basketballTournamentDirty = true;

            if (id === 'hibiya-edit-competition-select') {
                resetTournamentEditorForCompetitionSwitch();
                return;
            }

            syncTournamentEditorConditionalUi();
        });
    });

    [
        'hibiya-play-form',
        'hibiya-play-offense',
        'hibiya-play-defense',
        'hibiya-play-guaranteed',
    ].forEach(id => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => { basketballPlayDirty = true; });
        el?.addEventListener('change', () => { basketballPlayDirty = true; });
    });

    document.getElementById('hibiya-bball-save-numbers')?.addEventListener('click', async () => {
        await saveBasketballNumbers();
    });

    document.getElementById('hibiya-bball-reset-numbers')?.addEventListener('click', () => {
        resetBasketballDataEditor();
    });

    document.getElementById('hibiya-bball-run-numbers')?.addEventListener('click', async () => {
        await runBasketballDataFromSavedFacts();
    });

    document.getElementById('hibiya-bball-start-match')?.addEventListener('click', async () => {
        await requestStartBasketballMatch();
    });

    document.getElementById('hibiya-bball-end-match')?.addEventListener('click', async () => {
        await requestAutomaticEndBasketballMatch();
    });

    document.getElementById('hibiya-bball-save-play')?.addEventListener('click', async () => {
        await saveBasketballPlayPreset();
    });

    document.getElementById('hibiya-bball-reset-play')?.addEventListener('click', () => {
        resetBasketballPlayEditor();
    });

    document.getElementById('hibiya-bball-run-play')?.addEventListener('click', async () => {
        await runBasketballPlayPreset();
    });

    document.getElementById('hibiya-bball-open-tournament-editor')?.addEventListener('click', () => {
        setTournamentEditorOpen(true);
    });

    document.getElementById('hibiya-bball-cancel-tournament-edit')?.addEventListener('click', () => {
        cancelTournamentEditor();
    });

    document.getElementById('hibiya-bball-save-tournament')?.addEventListener('click', async () => {
        await saveTournamentEditor();
    });

    document.getElementById('hibiya-bball-auto-opponent')?.addEventListener('click', async () => {
        await autoDetermineAndLockOpponent();
    });

    document.getElementById('hibiya-bball-run-tournament-info')?.addEventListener('click', async () => {
        await runTournamentInfoForPreparation();
    });

    document.getElementById('hibiya-postgame-stats-mode')?.addEventListener('change', async event => {
        state.basketballPostgameStatsMode =
            event.target.value === '自定义'
                ? '自定义'
                : '自动生成';

        // 切换模式后必须重新确认，避免旧模式数据直接提交。
        state.basketballPostgamePreview = null;

        if (state.basketballPostgameStatsMode === '自定义') {
            const baseline =
                currentPostgameBaseline(
                    getBasketballViewState()
                );

            state.basketballPostgameCustomStats =
                cloneData(baseline);

            writePostgameCustomStats(
                baseline
            );
        } else {
            clearPostgameEditorFields();
        }

        await saveStateToMetadata();
        renderBasketballControl(true);
    });

    [
        'hibiya-postgame-points',
        'hibiya-postgame-rebounds',
        'hibiya-postgame-assists',
        'hibiya-postgame-steals',
        'hibiya-postgame-blocks',
        'hibiya-postgame-turnovers',
        'hibiya-postgame-fouls',
        'hibiya-postgame-stamina',
    ].forEach(id => {
        document.getElementById(id)?.addEventListener('input', () => {
            markPostgamePreviewDirty();

            // 任何修改都会让已保存状态失效，必须再次保存确认。
            setControlDisabled(
                document.getElementById('hibiya-bball-win'),
                true
            );
            setControlDisabled(
                document.getElementById('hibiya-bball-lose'),
                true
            );
            setControlDisabled(
                document.getElementById('hibiya-bball-end-match'),
                true
            );
        });
    });

    document.getElementById('hibiya-postgame-generate')?.addEventListener('click', async () => {
        await generatePostgameStatsPreview();
        renderBasketballControl(true);
    });

    document.getElementById('hibiya-postgame-reset')?.addEventListener('click', async () => {
        await resetPostgameStatsPreview();
        renderBasketballControl(true);
    });

    document.getElementById('hibiya-postgame-save')?.addEventListener('click', async () => {
        await savePostgameStatsPreview();
    });


    document
        .getElementById('hibiya-tournament-history-list')
        ?.addEventListener('click', async event => {
            const button =
                event.target.closest(
                    '[data-tournament-history-edit]'
                );

            if (!button) return;

            const id =
                String(
                    button.getAttribute(
                        'data-tournament-history-edit'
                    ) || ''
                );

            if (!id) return;

            await editTournamentHistory(id);
        });

    document
        .getElementById('hibiya-tournament-history-add')
        ?.addEventListener('click', async () => {
            await addManualTournamentHistory();
        });

    document.getElementById('hibiya-bball-win')?.addEventListener('click', async () => {
        await setBasketballOutcomeTarget('胜');
    });

    document.getElementById('hibiya-bball-lose')?.addEventListener('click', async () => {
        await setBasketballOutcomeTarget('负');
    });

    document.getElementById('hibiya-bball-clear-target')?.addEventListener('click', async () => {
        await clearBasketballOutcomeTarget('赛果导演目标已清除。');
    });

    document.getElementById('hibiya-current-refresh')?.addEventListener('click', async () => {
        await waitForMvu(5000);
        renderCurrentStatus();
        notify('当前状态已刷新。', 'success');
    });

    document.getElementById('hibiya-current-time-edit')?.addEventListener('click', () => {
        const editor = document.getElementById('hibiya-current-time-editor');
        setCurrentStatusEditorOpen(!!editor?.hidden);
    });

    document.getElementById('hibiya-current-edit-cancel')?.addEventListener('click', () => {
        setCurrentStatusEditorOpen(false);
    });

    document.getElementById('hibiya-current-auto-reset')?.addEventListener('click', () => {
        setCurrentStatusEditorValues(currentAutomaticTimeEnvironmentSnapshot());
        notify('编辑器已恢复为当前系统自动值；尚未写入。', 'info');
    });

    document.getElementById('hibiya-current-env-recalc')?.addEventListener('click', () => {
        recalcCurrentEditorEnvironment();
    });

    document.getElementById('hibiya-current-edit-save')?.addEventListener('click', async () => {
        await saveManualCurrentTimeEnvironment();
    });

    document.getElementById('hibiya-history-clear')?.addEventListener('click', async () => {
        state.relationshipHistory = [];
        await saveStateToMetadata();
        renderRelationshipHistory();
        notify('关系变化记录已清空；当前关系基线保留。', 'success');
    });

    document.getElementById('hibiya-refresh-mvu')?.addEventListener('click', async () => {
        const ok = await waitForMvu(5000);
        if (ok) await syncNaturalEnvironmentToLatestMvu('manual-refresh-environment');
        renderWorldStatus();

        // 用户主动点“刷新数据”视为明确要求丢弃未保存关系输入。
        relationEditorDirty = false;
        renderRelationEditor(true);

        notify(ok ? '已直接从 MVU 刷新数据。' : '仍未连接到 Mvu 全局对象。', ok ? 'success' : 'warning');

        // v1.9.3：状态栏“刷新数据”同时刷新已打开/已加载的人物图库。
        await refreshAllCharacterGalleries({ openOnly: false });
    });

    document.getElementById('hibiya-clear-one-shot')?.addEventListener('click', async () => {
        const cancelledSource = String(state.timePendingTransaction?.source || '');
        await clearOneShotPrompt();
        await clearRelationshipAutopilotPending();
        if (
            cancelledSource
            && cancelledSource !== 'mapTravel'
            && !['normalMessage', 'generationStarted', 'persistentSceneStart'].includes(cancelledSource)
        ) {
            state.timePendingTransaction = null;
            await saveStateToMetadata();
            await applyPersistentPrompt();
        }
        notify('一次性命令已清除。', 'success');
    });

    document.getElementById('hibiya-rel-auto-target-mode')?.addEventListener('change', async (event) => {
        state.relationshipAutopilotTargetMode =
            event.target.value === 'manual' ? 'manual' : 'auto';

        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
    });

    document.getElementById('hibiya-rel-auto-char')?.addEventListener('change', async (event) => {
        const name = String(event.target.value || '');

        if (HEROINES.includes(name)) {
            state.relationshipAutopilotCharacter = name;
            await saveStateToMetadata();
            renderRelationshipAutopilotUi();
        }
    });

    document.getElementById('hibiya-rel-auto-positive-intensity')?.addEventListener('change', async (event) => {
        const value = String(event.target.value || '');

        state.relationshipAutopilotPositiveIntensity =
            ['轻微', '明显', '强力'].includes(value) ? value : '明显';

        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
    });

    document.getElementById('hibiya-rel-auto-negative-intensity')?.addEventListener('change', async (event) => {
        const value = String(event.target.value || '');

        state.relationshipAutopilotNegativeIntensity =
            ['轻微', '明显', '严重'].includes(value) ? value : '明显';

        await saveStateToMetadata();
        renderRelationshipAutopilotUi();
    });

    document.getElementById('hibiya-rel-auto-courtship')?.addEventListener('click', async () => {
        await runRelationshipAutopilot('courtship');
    });

    document.getElementById('hibiya-rel-auto-decrease')?.addEventListener('click', async () => {
        await runRelationshipAutopilot('decrease');
    });

    document.getElementById('hibiya-perspective-char')?.addEventListener('change', () => {
        // 切换下拉框本身不会立刻改变当前视角；只有点击观察/控制/快速观察时才生效。
        renderHeroinePerspectiveUi();
    });

    document.getElementById('hibiya-perspective-observe')?.addEventListener('click', async () => {
        await enterHeroinePerspective('observe', { generate: true });
    });

    document.getElementById('hibiya-perspective-control')?.addEventListener('click', async () => {
        await enterHeroinePerspective('control', { generate: true });
    });

    document.querySelectorAll('[data-perspective-observe]').forEach(btn => {
        btn.addEventListener('click', async () => {
            await runQuickHeroineObservation(btn.dataset.perspectiveObserve || 'full');
        });
    });

    document.getElementById('hibiya-perspective-run')?.addEventListener('click', async () => {
        await runHeroinePerspectiveCommand();
    });

    document.getElementById('hibiya-perspective-exit')?.addEventListener('click', async () => {
        await exitHeroinePerspective();
    });

    document.getElementById('hibiya-todo-add')?.addEventListener('click', async () => {
        await manualAddTodo();
    });

    document.querySelector('[data-page="todo"]')?.addEventListener('click', async event => {
        const button = event.target?.closest?.('button');
        if (!button) return;
        const startId = button.dataset.todoStart;
        const completeId = button.dataset.todoComplete;
        const cancelId = button.dataset.todoCancel;
        const deleteId = button.dataset.todoDelete;
        if (startId) await updateTodoStatusManual(startId, 'in_progress');
        else if (completeId) await updateTodoStatusManual(completeId, 'completed');
        else if (cancelId) await updateTodoStatusManual(cancelId, 'cancelled');
        else if (deleteId && window.confirm('删除这条待办记录？此操作只删除待办账本，不改写已经发生的剧情。')) await deleteTodoManual(deleteId);
    });

    document.getElementById('hibiya-save-director')?.addEventListener('click', async () => {
        state.pacing = document.getElementById('hibiya-pacing').value;
        state.route = document.getElementById('hibiya-route').value;
        state.routeStrength = document.getElementById('hibiya-route-strength').value;
        state.storyFocus = document.getElementById('hibiya-story-focus').value;

        state.playerAgency = document.getElementById('hibiya-player-agency').value;
        state.dialogueDensity = document.getElementById('hibiya-dialogue-density').value;
        state.narrationDensity = document.getElementById('hibiya-narration-density').value;
        state.npcSpotlight = document.getElementById('hibiya-npc-spotlight').value;

        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderStateToUi();
        notify('持续导演参数已保存。', 'success');
    });

    document.getElementById('hibiya-advance-current')?.addEventListener('click', async () => {
        await advanceCurrentPlotOneStep();
    });

    document.getElementById('hibiya-world-event')?.addEventListener('click', async () => {
        await introduceWorldActiveEvent();
    });

    document.querySelectorAll('[data-time]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const target = btn.dataset.time;
            if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
                notify('请先退出女主幕后视角再进行主线时间快进，避免返回主角时出现时间/地点断层。', 'warning');
                return;
            }
            if (state.sceneActive && !state.sceneClosing) {
                notify('当前有持续场景锁定。时间快进会与持续场景冲突，请先点“结束当前场景并生成”。', 'warning');
                return;
            }
            const inferredTarget = inferredFastForwardClock(target);
            if (inferredTarget && !confirmTodoFastForward(inferredTarget, target)) return;
            await executeOneShot(
                `将当前剧情自然推进到“${target}”。中间没有重要内容的课堂、通勤、等待或重复活动可以概述或跳过；既定重要约定、事件与角色行动必须保留。`,
                true,
                { source: 'timeFastForward', timePolicy: 'explicit_target', targetLabel: target }
            );
        });
    });

    document.getElementById('hibiya-reset-custom-time')?.addEventListener('click', () => {
        const dateInput = document.getElementById('hibiya-custom-date');
        const timeInput = document.getElementById('hibiya-custom-time');
        if (dateInput) dateInput.value = '';
        if (timeInput) timeInput.value = '';
        notify('已重置自选日期和时间。', 'info');
    });

    document.getElementById('hibiya-run-custom-time')?.addEventListener('click', async () => {
        const date = document.getElementById('hibiya-custom-date').value;
        const time = document.getElementById('hibiya-custom-time').value;

        if (!date && !time) {
            notify('至少选择日期或时间。', 'warning');
            return;
        }

        if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
            notify('请先退出女主幕后视角再指定主线日期/时间，避免返回主角时出现时间线断层。', 'warning');
            return;
        }
        if (state.sceneActive && !state.sceneClosing) {
            notify('当前有持续场景锁定。指定日期/时间会与持续场景冲突，请先结束当前场景。', 'warning');
            return;
        }

        const target = [date, time].filter(Boolean).join(' ');
        const nowClock = todoWorldClock();
        let todoTargetClock = null;
        if (date && time) todoTargetClock = strictWorldClock({ date, time });
        else if (date && nowClock) todoTargetClock = strictWorldClock({ date, time: nowClock.time });
        else if (time && nowClock) {
            todoTargetClock = strictWorldClock({ date: nowClock.date, time });
            if (todoTargetClock && todoTargetClock.epochMinutes <= nowClock.epochMinutes) todoTargetClock = shiftWorldClock(todoTargetClock, 1440);
        }
        if (todoTargetClock && !confirmTodoFastForward(todoTargetClock, target)) return;
        await executeOneShot(
            `将剧情自然推进到 ${target}。如果目标早于当前剧情时间，不得倒退；无重要内容的中间过程可以压缩，但不得破坏既定时间线。`,
            true,
            {
                source: 'customTimeFastForward',
                timePolicy: 'explicit_target',
                targetDate: date,
                targetTime: time,
                targetLabel: target,
            }
        );
    });

    document.getElementById('hibiya-run-encounter')?.addEventListener('click', async () => {
        const name = document.getElementById('hibiya-encounter-char').value;
        const mode = document.getElementById('hibiya-encounter-mode').value;

        if ((state.heroinePerspectiveMode || 'protagonist') !== 'protagonist') {
            notify('“安排人物互动”属于陈予哲主线功能。请先退出女主幕后视角，避免把幕后场景误当成主角当前地点。', 'warning');
            return;
        }

        if (blockIfPersistentSceneWouldBeAbandoned(name)) {
            notify(`当前有持续场景正在锁定，而${name}不在该场景中。为避免“安排人物互动”强行跳出当前场景，请先结束持续场景。`, 'warning');
            return;
        }

        const instruction = mode === '自然'
            ? `【人物互动目标：${name}】从上一幕已经发生的终点继续，接下来优先创造陈予哲与${name}发生直接互动的合理机会。若${name}刚刚已经离场，不得把她重新当成还在原地；必须通过当场合理追上、已有联系方式、明确的稍后转场或下一次自然交集重新建立互动。若双方尚未认识，可以利用同班、社团、公开活动等本来存在的结构性交集完成自然初遇，但陈予哲在被介绍前不得凭空知道她是谁。不得为了“搭桥”新造有姓名、有连续对白或高存在感的临时NPC；无关同学、店员、路人只作为背景概括。进入互动后，镜头主要留给陈予哲与${name}，按双方真实关系和性格演绎，不保证关系进展。`
            : `【强制人物互动目标：${name}】本轮必须在不推翻上一幕终点的前提下，尽快向前建立陈予哲与${name}的直接互动。若目标刚刚离场，强制代表“尽快重新接触”，不是把她复位到原地；必须明确写出追上、联系、稍后主动寻找或合理转场。若双方尚未认识，可以借已有班级/社团/校园公开结构建立第一次接触，但陈予哲不能提前知道角色卡信息。无重要内容的课堂、走路、等待可压缩；禁止新造“坂口式”桥接NPC、临时朋友、搭话同学或连续说话的店员。除非已有重要人物本来就在场且必须参与，否则主要活跃人物应只有陈予哲与${name}。不得修改既定重要事实。`;

        await executeOneShot(instruction, true, { source: 'characterEncounter' });
    });

    // v1.7 双向联动：
    // 手动改三个数值 -> 自动反推阶段；
    // 手动选阶段 -> 自动填入该阶段基准值。
    ['hibiya-rel-closeness', 'hibiya-rel-trust', 'hibiya-rel-romance'].forEach(id => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => {
            relationEditorDirty = true;
            inferStageFromEditorValues();
        });
        el?.addEventListener('change', () => {
            relationEditorDirty = true;
            inferStageFromEditorValues();
        });
    });

    document.getElementById('hibiya-rel-stage')?.addEventListener('change', (event) => {
        applyStageDefaultsToEditor(event.target.value);
    });

    // 切换角色 = 放弃当前未保存编辑，读取新角色真实 MVU 值。
    document.getElementById('hibiya-rel-char')?.addEventListener('change', () => {
        relationEditorDirty = false;
        renderRelationEditor(true);
        renderRelationshipOverrideState();
    });

    // 明确点击“重新读取 MVU”才允许覆盖当前输入。
    document.getElementById('hibiya-rel-reload')?.addEventListener('click', () => {
        relationEditorDirty = false;
        renderRelationEditor(true);
        notify('已重新读取最新 MVU；未保存的输入已放弃。', 'success');
    });

    document.getElementById('hibiya-rel-apply-natural')?.addEventListener('click', async () => { await applyManualRelation({lock:false}); });
    document.getElementById('hibiya-rel-apply-lock')?.addEventListener('click', async () => { await applyManualRelation({lock:true}); });
    document.getElementById('hibiya-rel-unlock')?.addEventListener('click', async () => { await continueNaturalFromCurrent(document.getElementById('hibiya-rel-char')?.value); });
    document.getElementById('hibiya-rel-restore-snapshot')?.addEventListener('click', async () => { await restoreRelationshipSnapshot(document.getElementById('hibiya-rel-char')?.value); });
    document.getElementById('hibiya-rel-accept-snapshot')?.addEventListener('click', async () => { await acceptCurrentAndClearSnapshot(document.getElementById('hibiya-rel-char')?.value); });

    document.getElementById('hibiya-start-scene')?.addEventListener('click', async () => {
        await startPersistentSceneGoal();
    });

    document.getElementById('hibiya-end-scene')?.addEventListener('click', async () => {
        await requestEndCurrentScene();
    });

    document.getElementById('hibiya-reset-director')?.addEventListener('click', async () => {
        const keepOverrides = cloneData(state.relationshipOverrides || {});
        const keepSnapshots = cloneData(state.relationshipSnapshots || {});
        const keepScene = {
            sceneGoal: state.sceneGoal || '',
            sceneActive: !!state.sceneActive,
            sceneClosing: !!state.sceneClosing,
            sceneStartedAt: state.sceneStartedAt || null,
        };
        const keepPerspective = {
            heroinePerspectiveMode: state.heroinePerspectiveMode || 'protagonist',
            heroinePerspectiveCharacter: state.heroinePerspectiveCharacter || '',
            heroinePerspectiveLastFocus: state.heroinePerspectiveLastFocus || '',
        };

        const keepGameStartBaselineApplied = !!state.gameStartBaselineApplied;
        const keepGameStartBaselineVersion = Number(state.gameStartBaselineVersion || 0);
        const keepTimelineGuard = {
            lastTrustedWorldState: state.lastTrustedWorldState ? cloneData(state.lastTrustedWorldState) : null,
            timelineGuardVersion: Number(state.timelineGuardVersion || 0),
        };
        const keepTimeEngine = {
            timeEngineEnabled: state.timeEngineEnabled !== false,
            timeEngineVersion: Number(state.timeEngineVersion || TIME_ENGINE_VERSION),
            timePendingTransaction: state.timePendingTransaction ? cloneData(state.timePendingTransaction) : null,
            timeProcessedEvents: Array.isArray(state.timeProcessedEvents) ? [...state.timeProcessedEvents] : [],
            timeLastResult: state.timeLastResult ? cloneData(state.timeLastResult) : null,
            timeCommittedOverride: state.timeCommittedOverride ? cloneData(state.timeCommittedOverride) : null,
            timeLastCorrection: state.timeLastCorrection ? cloneData(state.timeLastCorrection) : null,
            timeAnomaly: state.timeAnomaly ? cloneData(state.timeAnomaly) : null,
        };
        const keepMapState = {
            mapDiscoveredLocations: Array.isArray(state.mapDiscoveredLocations) ? [...state.mapDiscoveredLocations] : ['fujiwara_home'],
            mapProcessedDiscoveryEvents: Array.isArray(state.mapProcessedDiscoveryEvents) ? [...state.mapProcessedDiscoveryEvents] : [],
            mapCurrentLocationId: state.mapCurrentLocationId || 'fujiwara_home',
            mapPendingTravel: state.mapPendingTravel || null,
            mapView: state.mapView ? { ...state.mapView } : { ...MAP_DEFAULT_VIEW },
        };

        const keepRelationshipAutopilot = {
            relationshipAutopilotTargetMode: state.relationshipAutopilotTargetMode || 'auto',
            relationshipAutopilotCharacter: state.relationshipAutopilotCharacter || '藤原千夏',
            relationshipAutopilotPositiveIntensity: state.relationshipAutopilotPositiveIntensity || '明显',
            relationshipAutopilotNegativeIntensity: state.relationshipAutopilotNegativeIntensity || '明显',
            relationshipAutopilotPending: null,
            relationshipAutopilotLastResult: state.relationshipAutopilotLastResult || null,
        };

        state = {
            ...DEFAULT_STATE,
            ...keepScene,
            ...keepPerspective,
            gameStartBaselineApplied: keepGameStartBaselineApplied,
            gameStartBaselineVersion: keepGameStartBaselineVersion,
            ...keepTimelineGuard,
            ...keepTimeEngine,
            ...keepMapState,
            ...keepRelationshipAutopilot,
            relationshipOverrides: keepOverrides,
            relationshipSnapshots: keepSnapshots,
        };

        await saveStateToMetadata();
        await applyPersistentPrompt();
        renderStateToUi();
        notify('持续导演参数已恢复默认；当前场景与关系手动状态保持不变。', 'success');
    });

    window.addEventListener('resize', () => {
        const fab = document.getElementById('hibiya-fab');
        if (fab) {
            const r = fab.getBoundingClientRect();
            setFabPosition(r.left, r.top, true);
        }
        if (panelOpen) positionPanelNearFab();
        syncMapFabPosition();
        if (mapOpen) scheduleMapRender();
    });
}

async function reapplyRelationshipOverridesToLatestMvu() {
    const entries = Object.entries(state.relationshipOverrides || {});
    if (!entries.length) return false;

    const variables = getLatestMvuData();
    if (!variables?.stat_data) return false;

    const next = cloneData(variables);
    let changed = false;

    for (const [name, rel] of entries) {
        const base = `${name}关系`;
        const current = next.stat_data?.[base] || {};

        if (Number(current.closeness) !== Number(rel.closeness)) {
            setPath(next.stat_data, `${base}.closeness`, rel.closeness);
            changed = true;
        }
        if (Number(current.trust) !== Number(rel.trust)) {
            setPath(next.stat_data, `${base}.trust`, rel.trust);
            changed = true;
        }
        if (Number(current.romance) !== Number(rel.romance)) {
            setPath(next.stat_data, `${base}.romance`, rel.romance);
            changed = true;
        }
        if (String(current.relationship_stage ?? '') !== String(rel.stage)) {
            setPath(next.stat_data, `${base}.relationship_stage`, rel.stage);
            changed = true;
        }
    }

    if (!changed) return false;

    try {
        await replaceLatestMvuData(next);
        renderWorldStatus();
        renderRelationEditor(false);
        return true;
    } catch (error) {
        console.warn(`[${EXT}] reapply relationship overrides failed`, error);
        return false;
    }
}

function bindSillyTavernEvents() {
    const context = ctx();
    const events = context?.eventTypes;
    const source = context?.eventSource;

    if (!events || !source?.on) return;

    const runPostGenerationRefresh = async (historySource = '自然剧情') => {
        await ensureGameStartWorldTimeBaseline();
        await settlePendingTimeTransaction();
        await reconcileCommittedWorldClockOverride();
        await syncNaturalEnvironmentToLatestMvu('post-generation-environment');
        await processTodoMarkers();
        await processMapDiscoveryMarkers();
        await reconcileObviousStaleCurrentScene();
        await reapplyRelationshipOverridesToLatestMvu();

        // 锁定值若被重新写回，先完成写回，再比较最终有效关系。
        await captureRelationshipChanges(historySource);

        await syncBasketballOutcomeTarget();
        await reconcileBasketballLifecycle();
        await reconcileAuthoritativeBasketballLedger();
        await applyPersistentPrompt();
        renderCurrentStatus();
        renderWorldStatus();
        renderBasketballControl(false);
        renderRelationEditor(false);
        renderHeroinePerspectiveUi();
        renderRelationshipAutopilotUi();
        renderTodoPage();
    };

    const refreshSoon = (historySource = '自然剧情') => {
        // 不同MVU版本/中转速度下变量更新完成时间可能明显滞后。多做两次后置幂等重检，
        // 避免时间引擎先写入后又被迟到的MVU旧时钟覆盖。
        [300, 900, 1800, 3200, 5200].forEach(delay => {
            setTimeout(() => runPostGenerationRefresh(historySource), delay);
        });
    };

    const captureNormalTimeTransaction = async sourceName => {
        if (state.timePendingTransaction) return;
        await beginTimeTransaction({
            source: sourceName,
            policy: currentTimePolicy(),
            force: false,
        });
        await applyPersistentPrompt();
    };

    if (events.MESSAGE_SENT) source.on(events.MESSAGE_SENT, async () => {
        // 玩家在异常回复之后直接继续发新消息 = 明确接受这条已显示回复；保留其临时时钟并清除异常标记。
        await acceptProvisionalTimeAnomaly();
        await captureNormalTimeTransaction('normalMessage');
    });

    if (events.GENERATION_STARTED) source.on(events.GENERATION_STARTED, async () => {
        // 若没有新玩家消息而直接再次生成，视为重生成异常回复：先回滚到该轮开始时钟。
        await rollbackProvisionalTimeAnomaly('generation-started');
        await captureNormalTimeTransaction('generationStarted');
    });

    if (events.CHAT_CHANGED) source.on(events.CHAT_CHANGED, async () => {
        readStateFromMetadata();
        await applyPersistentPrompt();
        renderStateToUi();

        // 切换聊天是新的数据源，明确清除编辑脏状态。
        relationEditorDirty = false;

        setTimeout(async () => {
            // 新聊天先校准正式游戏起点；已有进度不会被回退。
            await ensureGameStartWorldTimeBaseline();
            await syncNaturalEnvironmentToLatestMvu('chat-change-environment');
            await refreshTodoStatuses({ save: true });
            // 切换聊天时只同步比较基线，不把不同聊天之间的数值差异记为剧情变化。
            await syncRelationshipHistoryBaselineWithoutLog();
            await syncBasketballOutcomeTarget();
            await applyPersistentPrompt();
            renderCurrentStatus();
            renderWorldStatus();
            renderBasketballControl(true);
            renderRelationEditor(true);
            renderTodoPage();
        }, 250);
    });

    if (events.MESSAGE_RECEIVED) source.on(events.MESSAGE_RECEIVED, async () => {
        // v3.8.3：普通连续性不再把上一条助手正文复制进扩展提示。
        // 只做延迟MVU/控制台刷新，避免与前端自动续写发生“旧提示副本”竞态。
        refreshSoon(relationshipAutopilotHistorySource());
        schedulePendingMapTravelCommit();

        // 女主幕后镜头返回主角后的第一条主线回复已经生成，主角终点锁完成交接后即可清除。
        if ((state.heroinePerspectiveMode || 'protagonist') === 'protagonist' && state.heroinePerspectiveReturnAnchor) {
            setTimeout(async () => {
                state.heroinePerspectiveReturnAnchor = null;
                await saveStateToMetadata();
                await applyPersistentPrompt();
            }, 1500);
        }

        if (oneShotArmed) {
            setTimeout(() => clearOneShotPrompt(), 1200);
        }

        if (state.relationshipAutopilotPending) {
            scheduleRelationshipAutopilotFinalize();
        }

        // 某些版本MESSAGE_RECEIVED比GENERATION_ENDED更稳定，作为收束状态清理的备用触发。
        if (state.sceneActive && state.sceneClosing) {
            setTimeout(() => finalizeSceneCloseAfterGeneration(), 700);
        }
    });

    if (events.MESSAGE_SWIPED) source.on(events.MESSAGE_SWIPED, () => {
        // 切换候选回复时，若上一候选触发了临时时钟同步，先回滚再按新候选重新结算，避免时间残留。
        setTimeout(async () => {
            await rollbackProvisionalTimeAnomaly('message-swiped');
            await settlePendingTimeTransaction();
            await reapplyRelationshipOverridesToLatestMvu();
            await syncRelationshipHistoryBaselineWithoutLog();
            await syncBasketballOutcomeTarget();
            await processTodoMarkers();
            await applyPersistentPrompt();
            renderCurrentStatus();
            renderWorldStatus();
            renderBasketballControl(true);
            renderRelationEditor(false);
            renderTodoPage();
        }, 350);
    });

    if (events.GENERATION_ENDED) source.on(events.GENERATION_ENDED, async () => {
        await finalizeSceneCloseAfterGeneration();
        schedulePendingMapTravelCommit();

        const historySource = relationshipAutopilotHistorySource();

        if (oneShotArmed) {
            await clearOneShotPrompt();
        }

        // v3.8.3：不在GENERATION_ENDED瞬间重写包含正文副本的提示。
        // 自动续写直接依据真实聊天历史，延迟刷新只同步MVU/控制台状态。
        refreshSoon(historySource);

        if (state.relationshipAutopilotPending) {
            scheduleRelationshipAutopilotFinalize();
        }
    });
}

async function init() {
    try {
        createUi();
        await loadExternalMapLocations();
        readStateFromMetadata();
        normalizeTodoState();
        await refreshTodoStatuses({ save: false });
        renderStateToUi();
        await applyPersistentPrompt();
        bindSillyTavernEvents();

        await waitForMvu(15000);
        await ensureGameStartWorldTimeBaseline();
        await syncNaturalEnvironmentToLatestMvu('initial-environment-sync');
        await processMapDiscoveryMarkers();
        await ensureRelationshipHistoryBaseline();
        await reconcileAuthoritativeBasketballLedger();
        renderCurrentStatus();
        renderWorldStatus();
        renderBasketballControl(true);
        relationEditorDirty = false;
        renderRelationEditor(true);
        renderRelationshipOverrideState();
        startMvuRefreshLoop();

        console.info(`[${EXT}] v3.10.20 loaded; MVU direct mode = ${mvuReady}; game start = ${GAME_START_WORLD.date} ${GAME_START_WORLD.time}; heroine perspective = ${state.heroinePerspectiveMode}`);
    } catch (e) {
        console.error(`[${EXT}] init failed`, e);
        notify(`初始化失败：${e?.message ?? e}`, 'error');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
    init();
}

})();
