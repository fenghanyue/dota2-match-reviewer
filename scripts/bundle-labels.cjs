// Keep author-written labels readable. A single character above U+00FF
// otherwise makes V8 retain two bytes per code unit of a large script.
'use strict';
const vm=require('node:vm');

function escapeLabels(source,filename='bundle.js'){
 // Templates can expose raw spelling. Line continuations and existing
 // escapes need a full lexer. Preserve these inputs exactly as written.
 if(/\x60|\\(?:[^\x00-\xff]|[\r\n])|[\u2028\u2029]/.test(source))return source;
 const quotes=/'(?:[^'\\\r\n]|\\.)*'|"(?:[^"\\\r\n]|\\.)*"/g;
 const wide=/[^\x00-\xff]/g;
 const rewrite=fn=>source.replace(quotes,text=>text.replace(wide,fn));
 const escaped=rewrite(c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
 if(escaped===source||/[^\x00-\xff]/.test(escaped))return source;
 // Quote matching alone can misidentify /"…"/ as a string. Ask the JS
 // parser to accept a string-only line continuation at every candidate.
 // It fails inside a regular expression or identifier, so keep the original.
 const probe=rewrite(c=>'\\'+'\n'+c);
 try{new vm.Script(probe,{filename})}
 catch(error){if(error instanceof SyntaxError)return source;throw error}
 return escaped;
}
function compactScript(source,filename){
 // Only the generated copy loses indentation. Keep every line and all
 // spaces within strings and regular expressions. Raw template
 // text, line continuations and Unicode line separators can make leading
 // space significant, so retain those scripts byte for byte.
 if(/[\x60\u2028\u2029]|\\[\r\n]/.test(source))return source;
 return escapeLabels(source,filename).replace(/^[\t ]+/gm,'');
}
module.exports={escapeLabels,compactScript};
