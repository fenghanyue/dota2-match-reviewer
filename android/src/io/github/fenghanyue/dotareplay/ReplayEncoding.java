package io.github.fenghanyue.dotareplay;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;

/** Validate optional replay encodings before the atomic library rename.
 * Keep only row lengths and counters. Android 8 can import these JSON files
 * without loading Clarity, allocating expanded frames, or running JavaScript. */
final class ReplayEncoding {
    private int pathCount=-1, lifeCount=-1, heroCount=-1, cells, facts, points;
    private int names, casts, maxName=-1, maxCast=-1, maxPlayer=-1;
    private int latestUnitEnd, latestMedusaEnd, latestWardEnd;
    private boolean hasDeltas, fullShape=true;

    private static IOException invalid(String field) {
        return new IOException("Invalid replay data in "+field);
    }
    static int number(JsonReader j, String field) throws IOException {
        if(j.peek()!=JsonToken.NUMBER)throw invalid(field);
        return j.nextInt();
    }
    private static double decimal(JsonReader j,String field)throws IOException{
        if(j.peek()!=JsonToken.NUMBER)throw invalid(field);
        double value=j.nextDouble();
        if(!Double.isFinite(value))throw invalid(field);
        return value;
    }
    void check(boolean encoded,int players,double duration)throws IOException{
        if(latestUnitEnd>Math.round(duration*1000)+1)throw invalid("creeps duration");
        if(latestMedusaEnd>Math.round(duration*1000)+1)throw invalid("medusaGaze duration");
        if(latestWardEnd>Math.round(duration*1000)+1)throw invalid("deathWards duration");
        if(hasDeltas&&!encoded||encoded&&(!fullShape||heroCount!=players))throw invalid("frameDeltas");
        if(pathCount>=0&&(lifeCount!=players||pathCount!=players||maxName>=names||maxCast>=casts||maxPlayer>=players))
            throw invalid("battle references");
    }
    private void frameRows(JsonReader j,int[] previous,boolean heroes)throws IOException{
        j.beginArray();
        int i=0;
        while(j.hasNext()){
            if(i>=previous.length)throw invalid("frame rows");
            int old=previous[i];
            if(j.peek()==JsonToken.NUMBER){
                if(number(j,"frame repeat")!=0||old<=0)throw invalid("frame repeat");
                hasDeltas=true;
            }else if(j.peek()==JsonToken.NULL){
                j.nextNull();previous[i]=0;
            }else{
                j.beginArray();
                int n=0,mask=0;
                while(j.hasNext()){
                    if(++n>30)throw invalid("frame width");
                    if(n==1&&j.peek()==JsonToken.NUMBER){
                        double value=decimal(j,"frame start");
                        if(value<0){
                            if(old<=0||value!=(int)value||-value>=(1<<old))throw invalid("frame mask");
                            mask=-(int)value;
                        }
                    }else ReplayLibrary.inspectValue(j,4);
                }
                j.endArray();
                if(mask>0){
                    if(n!=Integer.bitCount(mask)+1)throw invalid("frame changes");
                    hasDeltas=true;
                }else previous[i]=n;
                if((cells+=previous[i])>18000000)throw invalid("frame size");
            }
            i++;
        }
        j.endArray();
        Arrays.fill(previous,i,previous.length,0);
        if(heroes){
            if(heroCount<0)heroCount=i;
            if(heroCount!=i)fullShape=false;
        }
    }
    void frames(JsonReader j)throws IOException{
        int[] heroes=new int[32], towers=new int[128];
        int count=0;
        j.beginArray();
        while(j.hasNext()){
            if(++count>100000||j.peek()!=JsonToken.BEGIN_ARRAY)throw invalid("frames");
            j.beginArray();
            int column=0;
            while(j.hasNext()){
                if(column==2||column==3){
                    if(j.peek()==JsonToken.BEGIN_ARRAY)frameRows(j,column==2?heroes:towers,column==2);
                    else{fullShape=false;ReplayLibrary.inspectValue(j,2);}
                }else ReplayLibrary.inspectValue(j,2);
                column++;
            }
            if(column!=4)fullShape=false;
            j.endArray();
        }
        j.endArray();
        if(count==0)throw invalid("empty frames");
    }

    private void track(JsonReader j,int stride,String field)throws IOException{
        int i=0;
        long t=0,x=0,y=0;
        j.beginArray();
        while(j.hasNext()){
            int value=number(j,field);
            int column=i++%stride;
            if(column==0){
                if(++points>2600000)throw invalid("battle track size");
                if(stride==3)t+=value<0?-1L-value:value;
                else{
                    if(value<t)throw invalid(field);
                    t=value;
                }
                if(t>86500000)throw invalid(field);
            }else if(stride==2){
                if(value!=0&&value!=1)throw invalid(field);
            }else if(column==1||column==2){
                if(column==1)x=stride==3?x+value:value;
                else y=stride==3?y+value:value;
                if(x<0||y<0||x>32768||y>32768)throw invalid(field);
            }
        }
        if(i%stride!=0)throw invalid(field);
        j.endArray();
    }
    private void rows(JsonReader j,String field,int min,int max)throws IOException{
        j.beginArray();
        int n=0;
        boolean flight=field.equals("flights"), hit=field.equals("hits"), innate=field.equals("innates");
        boolean connection=field.equals("connections"), mark=field.equals("heroMarks"), swap=field.equals("swaps");
        boolean child=field.equals("regions")||field.equals("moves")||field.equals("channels")||connection||swap;
        while(j.hasNext()){
            if(++facts>350000||j.peek()!=JsonToken.BEGIN_ARRAY)throw invalid(field);
            j.beginArray();
            int col=0,kind=-1,name=-1,start=-1,casterSerial=-1;
            while(j.hasNext()){
                if(col>=max)throw invalid(field);
                if(field.equals("regions")&&(col==11||col==12))track(j,4,field);
                else if(field.equals("flights")&&col==13&&kind!=2)track(j,3,field);
                else{
                    double value=decimal(j,field);
                    if((col==0||col==1&&(child||flight))&&(value<0||value>86500000||value!=(int)value))
                        throw invalid(field);
                    if(innate){
                        if(value!=(int)value || col==1&&(value<=start||value>86500000)
                                || col>=2&&col<=7&&value<0
                                || (col==3||col==4)&&(value==0||value>=16777215))throw invalid(field);
                        if(col==0)start=(int)value;
                        if(col==2)maxPlayer=Math.max(maxPlayer,(int)value);
                        if(col==5||col==6)maxName=Math.max(maxName,(int)value);
                    }
                    if(mark||swap){
                        if(col==0)start=(int)value;
                        if(col==1&&(value!=(int)value||value<=start||value>86500000||swap&&value-start>1500))
                            throw invalid(field);
                        if(col==(mark?2:3)){
                            if(value!=(int)value||value<0||value>=32)throw invalid(field);
                            maxPlayer=Math.max(maxPlayer,(int)value);
                        }
                        if(mark&&col==3&&value!=0&&value!=1||swap&&col>=4&&(value<=0||value>=32768))
                            throw invalid(field);
                    }
                    if(connection){
                        if(value!=(int)value || (col==4?value< -1:value<0) || col==1&&value<=start
                                || col==3&&(value==0||value>=16777215)
                                || col==6&&casterSerial==0&&value==0
                                || col==7&&value>500000 || col==9&&value>1)throw invalid(field);
                        if(col==0)start=(int)value;
                        if(col==4)maxPlayer=Math.max(maxPlayer,(int)value);
                        if(col==5)casterSerial=(int)value;
                    }
                    if(field.equals("actions")&&(value!=(int)value || col==2&&(value<0||value>=10)
                            || col==5&&(value<0||value>3) || col==6&&(value< -1||value>=10)))
                        throw invalid(field);
                    if(flight&&col==5){
                        kind=(int)value;
                        if(kind!=value||kind!=0&&name<0)throw invalid(field);
                    }
                    if(col==2&&child||flight&&col==6||hit&&col==13){
                        if(value!=(int)value||value<(child?0:-1))throw invalid(field);
                        maxCast=Math.max(maxCast,(int)value);
                    }
                    if(col==1&&(field.equals("casts")||field.equals("actions")||hit)||col==2&&(flight||field.equals("links"))||
                            col==25&&field.equals("regions")){
                        if(value!=(int)value||value<(flight?-1:0))throw invalid(field);
                        name=(int)value;
                        maxName=Math.max(maxName,name);
                    }
                }
                col++;
            }
            j.endArray();
            if(col<min||field.equals("flights")&&(kind<0||kind>2||kind==2&&col<18))throw invalid(field);
            n++;
        }
        j.endArray();
        if(field.equals("casts"))casts=n;
    }
    // Match the player's half-open lifetimes, point limit and 15 s time index.
    // Keep only the previous end for each handle, not the paths themselves.
    void creeps(JsonReader j)throws IOException{
        Set<String> seen=new HashSet<>();
        HashMap<Integer,Integer> ends=new HashMap<>();
        int count=0,largest=-1,tracks=0,samples=0,refs=0;
        j.beginObject();
        while(j.hasNext()){
            String field=j.nextName();
            if(!seen.add(field))throw invalid("duplicate creeps field");
            switch(field){
                case "version":
                    if(number(j,field)!=1)throw invalid("creeps version");
                    break;
                case "names":
                    j.beginArray();
                    while(j.hasNext()){
                        if(++count>1024||j.peek()!=JsonToken.STRING||!j.nextString().matches("[a-z0-9_]{1,96}"))
                            throw invalid("creeps names");
                    }
                    j.endArray();
                    break;
                case "tracks":
                    j.beginArray();
                    while(j.hasNext()){
                        j.beginArray();
                        int handle=number(j,field),index=number(j,field),kind=number(j,field),
                            team=number(j,field),end=number(j,field);
                        if(++tracks>50000||handle<=0||handle>=16777215||index<0||kind<0||kind>7||
                            (kind<4?team!=2&&team!=3:team!=4)||end<=0||end>86400001||!j.hasNext())
                            throw invalid("creeps track");
                        largest=Math.max(largest,index);
                        latestUnitEnd=Math.max(latestUnitEnd,end);
                        long t=0,x=0,y=0;
                        boolean first=true;
                        while(j.hasNext()){
                            int dt=number(j,field);
                            if(first){
                                Integer previous=ends.put(handle,end);
                                if(dt<0||dt>=end||previous!=null&&previous>dt)throw invalid("creeps start");
                                refs+=(end-1)/15000-dt/15000+1;
                                first=false;
                            }else if(dt==0)throw invalid("creeps time");
                            t+=Math.abs((long)dt);x+=number(j,field);y+=number(j,field);
                            int hp=number(j,field);
                            if(++samples>1200000||refs>250000||t>=end||x<=0||x>=32768||y<=0||y>=32768||hp<1||hp>100)
                                throw invalid("creeps position or health");
                        }
                        j.endArray();
                    }
                    j.endArray();
                    break;
                default: throw invalid("creeps field");
            }
        }
        j.endObject();
        if(seen.size()!=3||largest>=count)throw invalid("creeps references");
    }

    private void medusaGaze(JsonReader j)throws IOException{
        final String field="medusaGaze";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kind=number(j,field);
            int target=number(j,field),actor=number(j,field),parent=number(j,field),caster=number(j,field);
            int serial=number(j,field),source=number(j,field),length=number(j,field);
            int targetMask=number(j,field),sourceMask=number(j,field),radius=number(j,field);
            if(from<0||end<=from||end>86500000||kind<0||kind>2||target<0||target>=32
                    ||actor<0||actor>=32||parent<=0||parent>=16777215||caster<=0||caster>=16777215
                    ||serial<0||source<0||length< -1||length>86500000
                    ||targetMask<0||targetMask>15||sourceMask<0||sourceMask>15
                    ||(kind==0?parent!=caster||target!=actor||radius<1200||radius>4000:parent==caster||radius!=0))
                throw invalid(field);
            maxName=Math.max(maxName,source);
            maxPlayer=Math.max(maxPlayer,Math.max(actor,target));
            latestMedusaEnd=Math.max(latestMedusaEnd,end);
            j.beginArray();
            int previous=from, observations=0;
            while(j.hasNext()){
                if(kind!=2||++points>2600000)throw invalid(field);
                int time=number(j,field),x=number(j,field),y=number(j,field),mask=number(j,field);
                if(time<previous||time>=end||x<0||x>32768||y<0||y>32768||mask<0||mask>15)
                    throw invalid(field);
                previous=time;observations++;
            }
            j.endArray();
            if(kind==2&&observations==0||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    private void deathWards(JsonReader j)throws IOException{
        final String field="deathWards";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kind=number(j,field),actor=number(j,field);
            int handle=number(j,field),x=number(j,field),y=number(j,field),nominal=number(j,field);
            int wardMask=number(j,field),ownerMask=number(j,field);
            if(from<0||end<=from||end>86500000||kind<0||kind>1||actor<0||actor>=32
                    ||handle<=0||handle>=16777215||x<0||x>32768||y<0||y>32768
                    ||nominal< -1||nominal>86500000||wardMask<0||wardMask>15||ownerMask<0||ownerMask>15)
                throw invalid(field);
            maxPlayer=Math.max(maxPlayer,actor);
            latestWardEnd=Math.max(latestWardEnd,end);
            int previous=from;
            j.beginArray();
            while(j.hasNext()){
                if(++points>2600000)throw invalid(field);
                int t=number(j,field),px=number(j,field),py=number(j,field),mask=number(j,field);
                if(t<previous||t>=end||px<0||px>32768||py<0||py>32768||mask<0||mask>15)throw invalid(field);
                previous=t;
            }
            j.endArray(); j.endArray();
        }
        j.endArray();
    }

    void battle(JsonReader j)throws IOException{
        Set<String> seen=new HashSet<>();
        j.beginObject();
        while(j.hasNext()){
            String field=j.nextName();
            if(!seen.add(field))throw invalid("duplicate battle field");
            switch(field){
                case "version":
                    if(number(j,field)!=1)throw invalid("battle version");
                    break;
                case "names":
                    j.beginArray();
                    while(j.hasNext()){
                        if(++names>16384||j.peek()!=JsonToken.STRING||!j.nextString().matches("[a-z0-9_]{1,96}"))
                            throw invalid(field);
                    }
                    j.endArray();
                    break;
                case "paths": case "life":
                    int count=0;
                    j.beginArray();
                    while(j.hasNext()){
                        if(++count>32)throw invalid(field);
                        track(j,field.equals("life")?2:3,field);
                    }
                    j.endArray();
                    if(field.equals("life"))lifeCount=count;else pathCount=count;
                    break;
                case "casts": rows(j,field,16,25);break;
                case "actions": case "innates": rows(j,field,9,9);break;
                case "regions": rows(j,field,16,26);break;
                case "flights": rows(j,field,17,22);break;
                case "channels": rows(j,field,7,12);break;
                case "moves": rows(j,field,9,12);break;
                case "connections": rows(j,field,10,10);break;
                case "heroMarks": rows(j,field,4,4);break;
                case "swaps": rows(j,field,8,8);break;
                case "medusaGaze": medusaGaze(j);break;
                case "deathWards": deathWards(j);break;
                case "links": rows(j,field,9,14);break;
                case "hits": rows(j,field,8,14);break;
                case "globals": rows(j,field,6,8);break;
                case "shields": rows(j,field,8,8);break;
                case "diagnostics": ReplayLibrary.inspectValue(j,2);break;
                default: throw invalid("battle."+field);
            }
        }
        j.endObject();
        if(!seen.containsAll(Arrays.asList("version","names","paths","life","casts","regions","flights",
                "channels","moves","links","hits","globals")))throw invalid("incomplete battle");
    }
}
