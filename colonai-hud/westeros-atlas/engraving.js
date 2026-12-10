// Original illustrative court miniature, drawn in a limited engraving palette.
export function miniature(id){
 const variants={
 'person.eddard_stark':['#4a5046','#493d30',true],
 'person.robert_baratheon':['#64513b','#352e29',true],
 'person.jon_arryn':['#546066','#888476',true],
 'person.tywin_lannister':['#703e32','#a69b78',true],
 'person.catelyn_tully':['#505e61','#6f4431',false],
 'person.lysa_tully':['#58616c','#826348',false]
 };
 if(!variants[id])return '';
 const [cloth,hair,beard]=variants[id];
 return '<figure class="miniature"><svg viewBox="0 0 140 140" role="img" aria-label="Illustrative engraved court portrait"><defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="4" height="4"><path d="M-1 4 4-1M3 5 5 3" stroke="#3c3428" stroke-width=".7"/></pattern><clipPath id="oval"><ellipse cx="70" cy="70" rx="51" ry="62"/></clipPath></defs><ellipse cx="70" cy="70" rx="55" ry="66" fill="#cab37c"/><ellipse cx="70" cy="70" rx="52" ry="63" fill="#746b4f"/><g clip-path="url(#oval)" stroke="#3f392f" stroke-width="1.4"><path fill="url(#hatch)" d="M0 0H140V140H0z"/><path fill="'+cloth+'" d="M9 143Q13 115 37 108L53 100 60 88H81L89 99 104 105Q126 114 139 140Z"/><path fill="#bba07b" d="M56 78 79 80 80 99 68 108 54 99Z"/><path fill="'+hair+'" d="M43 84Q32 69 41 44Q42 23 62 22Q88 17 96 41L100 73 94 94 80 86 51 93Z"/><path fill="#cfb28a" d="M48 51Q48 37 63 32Q68 45 89 46L89 63 85 72 84 84Q76 96 65 95L53 88 48 75 44 70 42 59 46 59Z"/><path fill="#a88c6b" stroke="none" d="M75 49 85 47 87 52 82 58 77 60 74 71 67 72 71 67 72 55Z"/><path fill="none" d="m50 54 8-3 7 3m9-1 7-3 5 2m-34 7q6-3 11 0m12-1q4-3 9-1m-13 2-4 13 7 1m-13 8q7-3 14-1"/><path fill="'+hair+'" d="'+(beard?'M49 68Q55 78 61 79L66 75 76 75 82 78 87 68 85 87 76 98 64 100 53 88Z':'M45 45Q46 27 64 25L69 30Q49 37 51 57L50 79 57 92 49 104Q36 77 42 60Z')+'"/><path fill="none" stroke="#d0ba92" stroke-width=".8" d="M43 47q1-16 16-21m-15 29q0-17 14-23m17-7q13 3 17 15m-15-11q12 5 13 15"/><path fill="'+cloth+'" d="M45 101 61 112 52 120 32 106Zm40-3-19 14 10 9 24-16Z"/><path fill="url(#hatch)" d="M10 140 37 109 57 125 66 114 82 128 102 108 135 140Z"/><circle cx="72" cy="114" r="4" fill="#ceb67d"/></g></svg><figcaption>Illustrative court miniature</figcaption></figure>';
}
