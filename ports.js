"use strict";
// 稳定的存档顺序。使用近海锚地坐标，地区按今日地理称谓索引。
// 中文名 国家或地区 经度 纬度 主产货物序号（* 为补给港） 检索别名
const harbors = (() => {
 const result=[]
 let region
 const table=`
#星帆群岛
晴湾港 星帆群岛 -21.6 34.5 0 Qingwan
白松港 星帆群岛 -16.6 39.6 2 Baisong
琥珀港 星帆群岛 -17.2 31.5 4 Hupo
#西欧与北海
里斯本 葡萄牙 -9.36 38.61 1 Lisbon Lisboa
波尔图 葡萄牙 -8.79 41.12 1 Porto
塞维利亚 西班牙 -6.52 36.79 0 Seville Sevilla
加的斯 西班牙 -6.38 36.53 1 Cadiz
拉科鲁尼亚 西班牙 -8.32 43.45 3 Coruna
波尔多 法国 -1.22 45.64 1 Bordeaux
南特 法国 -2.35 47.19 1 Nantes
布雷斯特 法国 -4.68 48.28 3 Brest
圣马洛 法国 -2.08 48.71 1 Saint Malo
普利茅斯 英国 -4.16 50.29 2 Plymouth
伦敦 英国 1.1 51.55 2 London 泰晤士
利物浦 英国 -3.2 53.54 2 Liverpool
爱丁堡 英国 -3.1 56.03 2 Edinburgh
都柏林 爱尔兰 -6.02 53.34 2 Dublin
安特卫普 比利时 3.46 51.42 5 Antwerp
鹿特丹 荷兰 4.02 51.99 2 Rotterdam
阿姆斯特丹 荷兰 4.48 52.47 2 Amsterdam
汉堡 德国 8.48 53.99 3 Hamburg
卑尔根 挪威 4.85 60.31 3 Bergen
奥斯陆 挪威 10.56 59.22 3 Oslo
雷克雅未克 冰岛 -22.16 64.22 2* Reykjavik
托尔斯港 丹麦 -6.64 61.98 2* Torshavn 法罗群岛
#波罗的海
哥本哈根 丹麦 12.71 55.67 2 Copenhagen
吕贝克 德国 10.96 54.04 3 Lubeck
格但斯克 波兰 18.8 54.47 3 Gdansk 但泽
里加 拉脱维亚 23.99 57.18 3 Riga
塔林 爱沙尼亚 24.76 59.55 3 Tallinn
斯德哥尔摩 瑞典 18.95 59.42 9 Stockholm
赫尔辛基 芬兰 24.95 60.05 3 Helsinki
圣彼得堡 俄罗斯 29.55 59.99 3 Saint Petersburg
#地中海与黑海
直布罗陀 直布罗陀 -5.39 36.08 1 Gibraltar
马拉加 西班牙 -4.38 36.62 0 Malaga
瓦伦西亚 西班牙 -.26 39.43 0 Valencia
巴塞罗那 西班牙 2.24 41.33 1 Barcelona
帕尔马 西班牙 2.63 39.47 0* Palma 马略卡
马赛 法国 5.25 43.25 1 Marseille
热那亚 意大利 8.94 44.33 5 Genoa
比萨 意大利 10.21 43.66 1 Pisa
那不勒斯 意大利 14.21 40.76 0 Naples
巴勒莫 意大利 13.39 38.19 0 Palermo
威尼斯 意大利 12.46 45.35 5 Venice
的里雅斯特 意大利 13.67 45.64 3 Trieste
杜布罗夫尼克 克罗地亚 18.09 42.58 0 Dubrovnik
瓦莱塔 马耳他 14.55 35.94 1* Valletta
雅典 希腊 23.6 37.89 0 Athens 比雷埃夫斯
伊拉克利翁 希腊 25.14 35.44 0 Heraklion 克里特
伊斯坦布尔 土耳其 28.97 40.95 5 Istanbul 君士坦丁堡
伊兹密尔 土耳其 26.83 38.43 2 Izmir
特拉布宗 土耳其 39.73 41.07 5 Trabzon
敖德萨 乌克兰 30.82 46.47 3 Odessa
康斯坦察 罗马尼亚 28.74 44.13 3 Constanta
瓦尔纳 保加利亚 28.01 43.19 1 Varna
巴统 格鲁吉亚 41.54 41.69 3 Batumi
利马索尔 塞浦路斯 33.04 34.62 1 Limassol
贝鲁特 黎巴嫩 35.41 33.93 3 Beirut
雅法 以色列 34.68 32.05 0 Jaffa
亚历山大 埃及 29.85 31.28 0 Alexandria 亚力山卓 亚历山卓
的黎波里 利比亚 13.2 32.98 0 Tripoli
突尼斯 突尼斯 10.4 36.85 0 Tunis 迦太基
阿尔及尔 阿尔及利亚 3.09 36.84 0 Algiers
丹吉尔 摩洛哥 -5.8 35.84 2 Tangier
#西非与南非
休达 西班牙 -5.24 35.89 0 Ceuta
卡萨布兰卡 摩洛哥 -7.66 33.66 2 Casablanca
马德拉 葡萄牙 -16.94 32.57 1* Funchal 丰沙尔
拉斯帕尔马斯 西班牙 -15.35 28.11 8* Canarias 加那利
蓬塔德尔加达 葡萄牙 -25.65 37.69 1* Azores 亚速尔
普拉亚 佛得角 -23.49 14.88 8* Praia
达喀尔 塞内加尔 -17.39 14.6 9 Dakar
班珠尔 冈比亚 -16.57 13.53 3 Banjul
弗里敦 塞拉利昂 -13.31 8.53 3 Freetown
蒙罗维亚 利比里亚 -10.9 6.28 3 Monrovia
阿比让 科特迪瓦 -4.01 5.17 7 Abidjan
阿克拉 加纳 -.18 5.49 7 Accra
拉各斯 尼日利亚 3.39 6.32 3 Lagos
杜阿拉 喀麦隆 9.48 3.83 3 Douala
圣多美 圣多美和普林西比 6.81 .35 7* Sao Tome
罗安达 安哥拉 13.13 -8.78 8 Luanda
鲸湾港 纳米比亚 14.35 -22.91 2* Walvis Bay
开普敦 南非 18.32 -33.88 1 Cape Town 好望角
德班 南非 31.13 -29.89 8 Durban
#东非与红海
马普托 莫桑比克 32.74 -25.97 3 Maputo
索法拉 莫桑比克 34.87 -20.17 9 Sofala
莫桑比克岛 莫桑比克 40.81 -15.06 4 Mozambique
基尔瓦 坦桑尼亚 39.63 -8.92 9 Kilwa
桑给巴尔 坦桑尼亚 39.12 -6.16 4 Zanzibar
蒙巴萨 肯尼亚 39.76 -4.08 4 Mombasa
摩加迪沙 索马里 45.41 2 4 Mogadishu
马萨瓦 厄立特里亚 39.54 15.62 4 Massawa
苏伊士 埃及 32.57 29.84 0 Suez
吉达 沙特阿拉伯 39.03 21.46 4 Jeddah
亚丁 也门 44.96 12.73 4 Aden
马哈赞加 马达加斯加 46.26 -15.64 4 Mahajanga
路易港 毛里求斯 57.43 -20.12 8* Port Louis
维多利亚 塞舌尔 55.52 -4.59 4* Victoria
#印度洋与波斯湾
马斯喀特 阿曼 58.64 23.67 4 Muscat
霍尔木兹 伊朗 56.49 27.02 5 Hormuz
迪拜 阿联酋 55.2 25.35 4 Dubai
巴士拉 伊拉克 48.53 29.75 2 Basra
麦纳麦 巴林 50.58 26.31 5 Manama
卡拉奇 巴基斯坦 66.95 24.72 2 Karachi
第乌 印度 70.98 20.63 2 Diu
孟买 印度 72.73 18.89 2 Mumbai Bombay
果阿 印度 73.72 15.43 4 Goa
卡利卡特 印度 75.7 11.22 4 Calicut Kozhikode 科泽科德
科钦 印度 76.16 9.94 4 Cochin Kochi
马德拉斯 印度 80.37 13.05 2 Madras Chennai 金奈
加尔各答 印度 88 21.49 6 Calcutta Kolkata
吉大港 孟加拉国 91.77 22.16 6 Chittagong
科伦坡 斯里兰卡 79.78 6.94 6 Colombo 锡兰
马累 马尔代夫 73.49 4.12 4* Male
#东南亚
仰光 缅甸 96.25 16.36 3 Yangon
普吉 泰国 98.46 7.82 4 Phuket
马六甲 马来西亚 102.17 2.13 4 Malacca Melaka
新加坡 新加坡 103.82 1.19 4 Singapore
曼谷 泰国 100.57 13.4 8 Bangkok 阿瑜陀耶
西贡 越南 106.99 10.33 8 Saigon 胡志明市
会安 越南 108.39 15.87 5 Hoi An
海防 越南 106.87 20.78 6 Haiphong 河内
马尼拉 菲律宾 120.9 14.52 9 Manila
宿务 菲律宾 123.98 10.28 8 Cebu
文莱 文莱 115.13 5.1 4 Brunei
亚齐 印度尼西亚 95.23 5.66 4 Aceh
雅加达 印度尼西亚 106.83 -6.01 4 Jakarta 巴达维亚
泗水 印度尼西亚 112.79 -7.16 8 Surabaya
望加锡 印度尼西亚 119.32 -5.16 4 Makassar
安汶 印度尼西亚 128.1 -3.78 4 Ambon
特尔纳特 印度尼西亚 127.42 .76 4 Ternate 香料群岛
帝力 东帝汶 125.58 -8.49 4* Dili
#东亚
广州 中国 113.7 22.34 5 Guangzhou Canton 广东
澳门 中国 113.57 22.09 5 Macau Macao
泉州 中国 118.78 24.78 6 Quanzhou 刺桐 福建
厦门 中国 118.15 24.39 6 Xiamen 福建
福州 中国 119.81 26.13 6 Fuzhou 福建
宁波 中国 122 29.94 5 Ningbo 浙江
杭州 中国 121.23 30.42 5 Hangzhou 浙江
上海 中国 121.88 31.28 5 Shanghai
青岛 中国 120.4 35.98 6 Qingdao 山东
天津 中国 117.84 38.9 3 Tianjin
登州 中国 120.75 37.87 5 Dengzhou 蓬莱 山东
大连 中国 121.68 38.84 3 Dalian
高雄 中国 120.19 22.58 8 Kaohsiung 台湾 打狗
那霸 日本 127.59 26.22 8 Naha 琉球
长崎 日本 129.79 32.64 9 Nagasaki
堺 日本 135.39 34.58 5 Sakai 大阪
江户 日本 139.8 35.51 6 Edo 东京 Tokyo
函馆 日本 140.67 41.73 3 Hakodate
釜山 韩国 129.1 35.03 3 Busan 朝鲜
仁川 韩国 126.5 37.44 5 Incheon 朝鲜
海参崴 俄罗斯 131.88 43.01 3 Vladivostok 符拉迪沃斯托克
#大洋洲与太平洋
达尔文 澳大利亚 130.8 -12.44 3* Darwin
弗里曼特尔 澳大利亚 115.64 -32.06 2 Fremantle 珀斯
阿德莱德 澳大利亚 138.41 -34.86 1 Adelaide
墨尔本 澳大利亚 144.9 -37.94 2 Melbourne
悉尼 澳大利亚 151.36 -33.83 2 Sydney
布里斯班 澳大利亚 153.24 -27.19 8 Brisbane
奥克兰 新西兰 174.84 -36.8 2 Auckland
惠灵顿 新西兰 174.86 -41.39 2 Wellington
莫尔兹比港 巴布亚新几内亚 147.1 -9.53 3* Port Moresby
苏瓦 斐济 178.42 -18.21 8* Suva
阿皮亚 萨摩亚 -171.75 -13.77 7* Apia
帕皮提 法属波利尼西亚 -149.64 -17.49 8* Tahiti 大溪地
檀香山 美国 -157.9 21.24 8* Honolulu 夏威夷
关岛 美国 144.61 13.46 4* Guam 阿普拉
科罗尔 帕劳 134.41 7.29 4* Koror
汉加罗阿 智利 -109.5 -27.15 2* Hanga Roa 复活节岛
#北美大西洋岸
努克 格陵兰 -51.83 64.15 3* Nuuk 丹麦
圣约翰斯 加拿大 -52.62 47.57 3* St Johns 纽芬兰
哈利法克斯 加拿大 -63.49 44.56 3 Halifax
魁北克 加拿大 -71.1 46.89 3 Quebec
波士顿 美国 -70.88 42.31 3 Boston
纽约 美国 -74.03 40.56 3 New York 新阿姆斯特丹
查尔斯顿 美国 -79.81 32.7 2 Charleston
圣奥古斯丁 美国 -81.24 29.9 8 St Augustine
新奥尔良 美国 -89.17 28.96 8 New Orleans
汉密尔顿 百慕大 -64.84 32.26 8* Hamilton 英国
#加勒比海
拿骚 巴哈马 -77.36 25.13 8 Nassau
哈瓦那 古巴 -82.36 23.2 8 Havana
圣地亚哥 古巴 -75.88 19.93 8 Santiago de Cuba
皇家港 牙买加 -76.86 17.9 8 Port Royal 金斯敦
太子港 海地 -72.44 18.58 7 Port au Prince
圣多明各 多米尼加 -69.88 18.4 8 Santo Domingo
圣胡安 波多黎各 -66.1 18.53 8 San Juan 美国
布里奇敦 巴巴多斯 -59.68 13.07 8* Bridgetown
西班牙港 特立尼达和多巴哥 -61.57 10.62 7 Port of Spain
韦拉克鲁斯 墨西哥 -96.06 19.21 9 Veracruz
坎佩切 墨西哥 -90.61 19.87 7 Campeche
伯利兹城 伯利兹 -88.12 17.49 3 Belize
波托韦洛 巴拿马 -79.7 9.59 9 Portobelo
卡塔赫纳 哥伦比亚 -75.64 10.4 9 Cartagena
马拉开波 委内瑞拉 -71.55 11.02 7 Maracaibo
加拉加斯 委内瑞拉 -66.94 10.68 7 Caracas 拉瓜伊拉
#南美大西洋岸
乔治敦 圭亚那 -58.13 6.88 8 Georgetown
帕拉马里博 苏里南 -55.19 5.99 8 Paramaribo
卡宴 法属圭亚那 -52.3 5.02 7 Cayenne 法国
贝伦 巴西 -48.45 -1.24 7 Belem 亚马孙
累西腓 巴西 -34.8 -8.04 8 Recife 伯南布哥
萨尔瓦多 巴西 -38.57 -12.99 8 Salvador 巴伊亚
里约热内卢 巴西 -43.13 -22.99 7 Rio de Janeiro
桑托斯 巴西 -46.34 -24.05 8 Santos
蒙得维的亚 乌拉圭 -56.22 -34.97 2 Montevideo
布宜诺斯艾利斯 阿根廷 -58.28 -34.57 9 Buenos Aires
圣胡利安 阿根廷 -67.62 -49.27 2* San Julian
乌斯怀亚 阿根廷 -68.25 -54.86 3* Ushuaia 火地岛
#美洲太平洋岸
瓦尔帕莱索 智利 -71.68 -32.99 1 Valparaiso 圣地亚哥港
康塞普西翁 智利 -73.17 -36.64 3 Concepcion
阿里卡 智利 -70.4 -18.47 9 Arica
卡亚俄 秘鲁 -77.21 -12.05 9 Callao 利马
瓜亚基尔 厄瓜多尔 -80.36 -3.09 7 Guayaquil
巴拿马城 巴拿马 -79.51 8.88 9 Panama
阿卡普尔科 墨西哥 -99.87 16.78 9 Acapulco
马萨特兰 墨西哥 -106.49 23.17 9 Mazatlan
圣迭戈 美国 -117.27 32.66 1 San Diego
洛杉矶 美国 -118.27 33.67 1 Los Angeles
旧金山 美国 -122.56 37.81 9 San Francisco 三藩市
西雅图 美国 -122.42 47.61 3 Seattle
温哥华 加拿大 -123.25 49.28 3 Vancouver
锡特卡 美国 -135.47 57.02 3* Sitka 阿拉斯加
荷兰港 美国 -166.5 53.96 3* Dutch Harbor 阿拉斯加
`
 for(const line of table.trim().split('\n')){
   if(line.startsWith('#')){region=line.slice(1);continue}
   const [name,country,x,y,goods,...alias]=line.split(' ')
   result.push({name,country,x:+x,y:+y,special:+goods[0],supply:goods.endsWith('*'),region,alias:alias.join(' ')})
 }
 return result
})()
