-- =====================================================================
--  SOUR RIOT  ·  Starter topics and news sources
--  Run after schema.sql. Safe to re-run.
--  Feed URLs are a starter list: the collector marks any feed that keeps
--  failing as inactive, and you can add or fix sources in Admin → Sources.
-- =====================================================================

insert into public.topics (slug, name, description, keywords, sort) values
('politics',  'Politics',          'Parliament, elections, parties, policy',
  array['election','parliament','lok sabha','rajya sabha','minister','bjp','congress','aap','policy','government','chief minister','mla','mp ','चुनाव','सरकार','मंत्री','संसद'], 10),
('local',     'Local & Cities',    'City news, civic issues, transport, local government',
  array['bengaluru','bangalore','mumbai','delhi','chennai','hyderabad','kolkata','pune','metro','bbmp','traffic','civic','municipal','ward','pothole','bus','water supply','ಬೆಂಗಳೂರು'], 20),
('tech',      'Tech & AI',         'Technology, startups, AI, gadgets',
  array['ai ','artificial intelligence','startup','tech','software','app ','smartphone','chip','semiconductor','cyber','data','openai','google','apple','5g','isro'], 30),
('business',  'Business & Money',  'Markets, economy, companies, personal finance',
  array['sensex','nifty','market','economy','gdp','inflation','rbi','rupee','stock','ipo','bank','tax','gst','budget','price','शेयर','बाजार'], 40),
('sports',    'Sports & Cricket',  'Cricket, football, Olympics and more',
  array['cricket','ipl','bcci','test match','odi','t20','football','isl','olympic','hockey','kabaddi','tennis','badminton','chess','virat','rohit','क्रिकेट'], 50),
('entertainment','Entertainment',  'Films, OTT, music, celebrities',
  array['film','movie','bollywood','box office','ott','netflix','prime video','trailer','actor','actress','music','album','tollywood','sandalwood','kollywood','फिल्म'], 60),
('science-health','Science & Health','Science, space, health and medicine',
  array['science','space','research','study','health','hospital','doctor','vaccine','disease','medical','nasa','isro','climate science','स्वास्थ्य'], 70),
('jobs-education','Jobs & Education','Exams, jobs, hiring, colleges, schools',
  array['exam','neet','jee','upsc','cbse','result','university','college','school','jobs','hiring','layoff','recruitment','students','परीक्षा'], 80),
('environment','Environment',      'Climate, pollution, wildlife, weather',
  array['climate','pollution','aqi','monsoon','rain','flood','heatwave','forest','wildlife','tiger','environment','emission','cyclone','drought','मौसम'], 90),
('culture-history','Culture & History','Culture, heritage, history, festivals, religion',
  array['heritage','history','temple','festival','culture','archaeology','ancient','tradition','diwali','dussehra','eid','christmas','veda','sanskrit','museum'], 100)
on conflict (slug) do update set name = excluded.name, description = excluded.description,
  keywords = excluded.keywords, sort = excluded.sort;

insert into public.sources (name, feed_url, homepage, type, lang, default_topic, verified) values
-- English
('The Hindu · National',     'https://www.thehindu.com/news/national/feeder/default.rss',           'https://www.thehindu.com', 'outlet', 'en', null, true),
('The Hindu · Karnataka',    'https://www.thehindu.com/news/national/karnataka/feeder/default.rss', 'https://www.thehindu.com', 'outlet', 'en', 'local', true),
('The Hindu · Business',     'https://www.thehindu.com/business/feeder/default.rss',                'https://www.thehindu.com', 'outlet', 'en', 'business', true),
('The Hindu · Sci-Tech',     'https://www.thehindu.com/sci-tech/feeder/default.rss',                'https://www.thehindu.com', 'outlet', 'en', 'tech', true),
('The Indian Express',       'https://indianexpress.com/feed/',                                      'https://indianexpress.com', 'outlet', 'en', null, true),
('NDTV · Top Stories',       'https://feeds.feedburner.com/ndtvnews-top-stories',                   'https://www.ndtv.com', 'outlet', 'en', null, true),
('Mint · News',              'https://www.livemint.com/rss/news',                                   'https://www.livemint.com', 'outlet', 'en', 'business', true),
('BBC News · India',         'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml',              'https://www.bbc.com/news/world/asia/india', 'outlet', 'en', null, true),
('Scroll',                   'https://feeds.feedburner.com/ScrollinArticles.rss',                   'https://scroll.in', 'outlet', 'en', null, true),
('The Better India',         'https://thebetterindia.com/feed/',                                    'https://thebetterindia.com', 'outlet', 'en', null, false),
('Inc42',                    'https://inc42.com/feed/',                                             'https://inc42.com', 'outlet', 'en', 'tech', false),
('ESPNcricinfo',             'https://www.espncricinfo.com/rss/content/story/feeds/0.xml',          'https://www.espncricinfo.com', 'outlet', 'en', 'sports', true),
('Down To Earth',            'https://www.downtoearth.org.in/rss/india',                            'https://www.downtoearth.org.in', 'outlet', 'en', 'environment', true),
-- Fact-checkers
('Alt News',                 'https://www.altnews.in/feed/',                                        'https://www.altnews.in', 'factcheck', 'en', null, true),
('Factly',                   'https://factly.in/feed/',                                             'https://factly.in', 'factcheck', 'en', null, true),
('Vishvas News',             'https://www.vishvasnews.com/feed/',                                   'https://www.vishvasnews.com', 'factcheck', 'hi', null, true),
-- Hindi
('BBC Hindi',                'https://feeds.bbci.co.uk/hindi/rss.xml',                              'https://www.bbc.com/hindi', 'outlet', 'hi', null, true),
('NDTV India',               'https://feeds.feedburner.com/ndtvkhabar-latest',                      'https://ndtv.in', 'outlet', 'hi', null, true),
('TV9 Hindi',                'https://www.tv9hindi.com/feed',                                       'https://www.tv9hindi.com', 'outlet', 'hi', null, false),
('Amar Ujala',               'https://www.amarujala.com/rss/breaking-news.xml',                     'https://www.amarujala.com', 'outlet', 'hi', null, false),
-- Kannada
('Oneindia Kannada',         'https://kannada.oneindia.com/rss/feeds/kannada-news-fb.xml',          'https://kannada.oneindia.com', 'outlet', 'kn', null, false),
('Vijay Karnataka',          'https://vijaykarnataka.com/rssfeedsdefault.cms',                      'https://vijaykarnataka.com', 'outlet', 'kn', null, false),
-- Tamil
('BBC Tamil',                'https://feeds.bbci.co.uk/tamil/rss.xml',                              'https://www.bbc.com/tamil', 'outlet', 'ta', null, true),
('Oneindia Tamil',           'https://tamil.oneindia.com/rss/feeds/tamil-news-fb.xml',              'https://tamil.oneindia.com', 'outlet', 'ta', null, false),
-- Telugu
('BBC Telugu',               'https://feeds.bbci.co.uk/telugu/rss.xml',                             'https://www.bbc.com/telugu', 'outlet', 'te', null, true),
('Oneindia Telugu',          'https://telugu.oneindia.com/rss/feeds/telugu-news-fb.xml',            'https://telugu.oneindia.com', 'outlet', 'te', null, false),
-- Marathi
('BBC Marathi',              'https://feeds.bbci.co.uk/marathi/rss.xml',                            'https://www.bbc.com/marathi', 'outlet', 'mr', null, true),
('Loksatta',                 'https://www.loksatta.com/feed/',                                      'https://www.loksatta.com', 'outlet', 'mr', null, false),
-- Punjabi
('BBC Punjabi',              'https://feeds.bbci.co.uk/punjabi/rss.xml',                            'https://www.bbc.com/punjabi', 'outlet', 'pa', null, true),
-- Bengali
('BBC Bangla',               'https://feeds.bbci.co.uk/bengali/rss.xml',                            'https://www.bbc.com/bengali', 'outlet', 'bn', null, true),
-- Reddit
('r/india',                  'https://www.reddit.com/r/india/.rss',                                 'https://www.reddit.com/r/india', 'reddit', 'en', null, false),
('r/bangalore',              'https://www.reddit.com/r/bangalore/.rss',                             'https://www.reddit.com/r/bangalore', 'reddit', 'en', 'local', false),
('r/IndiaTech',              'https://www.reddit.com/r/IndiaTech/.rss',                             'https://www.reddit.com/r/IndiaTech', 'reddit', 'en', 'tech', false)
on conflict (feed_url) do update set name = excluded.name, homepage = excluded.homepage, type = excluded.type,
  lang = excluded.lang, default_topic = excluded.default_topic, verified = excluded.verified;
