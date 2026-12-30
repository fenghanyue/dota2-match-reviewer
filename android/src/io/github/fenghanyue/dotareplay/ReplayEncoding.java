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
    private int runeName=-1,runeBinding=-1;
    private int latestBrewEnd;
    private int latestBaneEnd;
    private int latestBattleUnitEnd,latestUnitEnd, latestMedusaEnd, latestWardEnd,latestTombEnd,latestIoOrbitEnd;
    private int latestRelocateEnd, latestIoTetherEnd, latestSilencerEnd, latestEarthSpiritEnd, latestBrewStateEnd, latestDazzleEnd, latestBearEnd, latestWindEnd, latestSeerEnd, latestTideAnchorEnd;
    private int latestVenomEnd, latestPlagueWardEnd, latestPhoenixEnd;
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
        if(latestBrewEnd>Math.round(duration*1000)+1)throw invalid("brewSpirits or brewPulls duration");
        if(latestBaneEnd>Math.round(duration*1000)+1)throw invalid("baneStates duration");
        if(latestSeerEnd>Math.round(duration*1000)+1)throw invalid("seerUnits duration");
        if(latestVenomEnd>Math.round(duration*1000)+1)throw invalid("venomancerStates duration");
        if(latestPlagueWardEnd>Math.round(duration*1000)+1)throw invalid("plagueWards duration");
        if(latestBattleUnitEnd>Math.round(duration*1000)+1)throw invalid("battle unit duration");
        if(latestWindEnd>Math.round(duration*1000)+1)throw invalid("windTargets duration");
        if(latestBearEnd>Math.round(duration*1000)+1)throw invalid("spiritBears duration");
        if(latestDazzleEnd>Math.round(duration*1000)+1)throw invalid("dazzleProjection duration");
        if(latestBrewStateEnd>Math.round(duration*1000)+1)throw invalid("brewStates duration");
        if(latestSilencerEnd>Math.round(duration*1000)+1)throw invalid("silencerStates duration");
        if(latestEarthSpiritEnd>Math.round(duration*1000)+1)throw invalid("earthSpirit duration");
        if(latestPhoenixEnd>Math.round(duration*1000)+1)throw invalid("phoenixCues duration");
        if(latestUnitEnd>Math.round(duration*1000)+1)throw invalid("creeps duration");
        if(latestMedusaEnd>Math.round(duration*1000)+1)throw invalid("medusaGaze duration");
        if(latestWardEnd>Math.round(duration*1000)+1)throw invalid("deathWards duration");
        if(latestTombEnd>Math.round(duration*1000)+1)throw invalid("deathTombs duration");
        if(latestTideAnchorEnd>Math.round(duration*1000)+1)throw invalid("tideAnchors duration");
        if(latestIoTetherEnd>Math.round(duration*1000)+1)throw invalid("ioTethers duration");
        if(latestIoOrbitEnd>Math.round(duration*1000)+1)throw invalid("ioSpirits duration");
        if(latestRelocateEnd>Math.round(duration*1000)+1)throw invalid("relocates duration");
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
            }else if(field.equals("channels")&&(value<0||value>15))throw invalid(field);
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
                else if(field.equals("channels")&&col==10&&j.peek()==JsonToken.BEGIN_ARRAY){
                    // Shackles ends with [time,x,y,vision,...] for non-hero targets,
                    // or [] for a hero. Other channels can use a numeric proof time.
                    track(j,4,field);
                    if(j.hasNext())throw invalid(field);
                }else{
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
                    // A rune may carry its original type after the binding
                    // name. Check the dictionary after reading all tables.
                    if(col==26&&field.equals("regions")){
                        if(value!=(int)value||value< -1||value>255||runeBinding>=0&&runeBinding!=name)
                            throw invalid(field);
                        runeBinding=name;
                    }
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
    private void ioTethers(JsonReader j)throws IOException {
        final String field="ioTethers";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int start=number(j,field),end=number(j,field),cast=number(j,field),
                target=number(j,field),kind=number(j,field);
            if(start<0||end<=start||end>86500000||cast<0||target<=0||target>=16777215||kind<0||kind>2)
                throw invalid(field);
            maxCast=Math.max(maxCast,cast);
            latestIoTetherEnd=Math.max(latestIoTetherEnd,end);
            j.beginArray();
            for(int after=start;j.hasNext();){
                if(++facts>350000)throw invalid(field);
                int a=number(j,field),b=number(j,field);
                if(a<after||b<=a||b>end)throw invalid(field);
                after=b;
            }
            j.endArray();
            j.beginArray();
            for(int previous=start;j.hasNext();){
                if(++points>2600000)throw invalid(field);
                int t=number(j,field),x=number(j,field),y=number(j,field),mask=number(j,field);
                if(t<previous||t>=end||x<=0||x>=32768||y<=0||y>=32768||mask<0||mask>15)
                    throw invalid(field);
                previous=t;
            }
            j.endArray();j.endArray();
        }
        j.endArray();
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

    private void ioSpirits(JsonReader j)throws IOException{
        final String field="ioSpirits";
        j.beginArray();
        int intervals=0,samples=0;
        while(j.hasNext()){
            if(++facts>350000||++intervals>10000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),actor=number(j,field),owner=number(j,field),form=number(j,field);
            if(from<0||end<=from||end>86500000||actor<0||actor>=32||owner<=0||owner>=16777215||form<0||form>1)
                throw invalid(field);
            latestIoOrbitEnd=Math.max(latestIoOrbitEnd,end);
            maxPlayer=Math.max(maxPlayer,actor);
            j.beginArray();
            int prev=from-1;
            while(j.hasNext()){
                if(++points>2600000||++samples>400000)throw invalid(field);
                int t=number(j,field),radius=number(j,field),enemy=number(j,field);
                if(t<=prev||t>=end||prev==from-1&&t!=from||radius<150||radius>750||
                        enemy!=0&&(enemy<150||enemy>750))throw invalid(field);
                prev=t;
            }
            j.endArray();
            if(prev<from||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    // Both endpoints are sampled together, with independent vision masks.
    private void pairedTrack(JsonReader j,String field,int from,int end)throws IOException {
        j.beginArray();
        int previous=from,observations=0;
        while(j.hasNext()){
            if(++points>2600000)throw invalid(field);
            int time=number(j,field);
            if(time<previous||time>=end||observations==0&&time!=from)throw invalid(field);
            for(int i=0;i<2;i++){
                int x=number(j,field),y=number(j,field),mask=number(j,field);
                if(x<=0||x>=32768||y<=0||y>=32768||mask<0||mask>15)throw invalid(field);
            }
            observations++;previous=time;
        }
        j.endArray();
        if(observations==0||j.hasNext())throw invalid(field);
    }
    private void baneStates(JsonReader j)throws IOException {
        final String field="baneStates";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field),kind=number(j,field);
            int target=number(j,field),unit=number(j,field),source=number(j,field),ability=number(j,field);
            int serial=number(j,field),normal=number(j,field),dx=number(j,field),dy=number(j,field),old=number(j,field);
            if(from<0||end<=from||end>86500000||cast<0||kind<0||kind>3||target< -1||target>=32||
                unit<=0||unit>=16777215||source<=0||source>=16777215||ability<=0||ability>=16777215||
                serial<0||normal<=0||normal>86500000||dx< -32768||dx>32768||dy< -32768||dy>32768||
                old<0||old>=16777215||old==unit||kind!=0&&(dx!=0||dy!=0||old!=0))throw invalid(field);
            maxCast=Math.max(maxCast,cast);
            maxPlayer=Math.max(maxPlayer,target);
            latestBaneEnd=Math.max(latestBaneEnd,end);
            pairedTrack(j,field,from,end);
            j.endArray();
        }
        j.endArray();
    }
    private void rubickEvents(JsonReader j,String field)throws IOException{
        boolean steal=field.equals("spellSteals");
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int at=number(j,field),cast=number(j,field),a=number(j,field),b=number(j,field);
            int x=number(j,field),y=number(j,field);
            if(at<0||at>86500000||cast<0||b<=0||b>=16777215)throw invalid(field);
            maxCast=Math.max(maxCast,cast);
            if(steal){
                if(a<0||x<=0||y<=0)throw invalid(field);
                maxName=Math.max(maxName,a);
            }else{
                if(a<=0||a>=16777215||a==b||x< -1||y< -1||x>=32||y>=32)throw invalid(field);
                maxPlayer=Math.max(maxPlayer,Math.max(x,y));
                for(int i=0;i<6;i++){
                    int value=number(j,field);
                    if(i<4?value<=0||value>=32768:value<0||value>15)throw invalid(field);
                }
            }
            j.endArray();
        }
        j.endArray();
    }

    private void sunders(JsonReader j,String field)throws IOException {
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            for(int i=0;i<14;i++){
                int v=number(j,field);
                if(v<0||i==0&&v>86500000||i==2&&(v==0||v>=16777215)||(i==4||i==5)&&v>15)
                    throw invalid(field);
                if(i==1)maxCast=Math.max(maxCast,v);
            }
            j.endArray();
        }
        j.endArray();
    }

    private void windTargets(JsonReader j)throws IOException {
        final String field="windTargets";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field),kind=number(j,field);
            int a=number(j,field),first=number(j,field),serial=number(j,field);
            int b=number(j,field),second=number(j,field),otherSerial=number(j,field);
            if(from<0||end<=from||end>86500000||cast<0||kind<0||kind>2||
                a<=0||a>=16777215||b>=16777215||a==b||serial<=0||
                first< -1||first>=32||second< -1||second>=32||
                (kind==0?b!=0||second!=-1:b<=0)||(kind==1?otherSerial<=0:otherSerial!=0)||
                kind==2&&first<0)throw invalid(field);
            maxCast=Math.max(maxCast,cast);
            maxPlayer=Math.max(maxPlayer,Math.max(first,second));
            latestWindEnd=Math.max(latestWindEnd,end);
            pairedTrack(j,field,from,end);
            j.endArray();
        }
        j.endArray();
    }

    private void brewUnits(JsonReader j,String field)throws IOException {
        final boolean pull=field.equals("brewPulls");
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field);
            if(from<0||end<=from||end>86500000||cast<0)throw invalid(field);
            latestBrewEnd=Math.max(latestBrewEnd,end);
            maxCast=Math.max(maxCast,cast);
            if(pull){
                int fire=number(j,field),target=number(j,field),ally=number(j,field);
                if(fire<=0||target<=0||fire==target||ally<0||ally>1)throw invalid(field);
                for(int point=0;point<2;point++){
                    int x=number(j,field),y=number(j,field);
                    if(x<0||x>=32768||y<0||y>=32768||(x==0)!=(y==0))throw invalid(field);
                }
                int mask=number(j,field);
                if(mask<0||mask>15)throw invalid(field);
                pairedTrack(j,field,from,end);
            }else{
                int handle=number(j,field),reason=number(j,field);
                if(handle<=0||handle>=16777215||reason<0||reason>3)throw invalid(field);
                int previous=-1;
                j.beginArray();
                while(j.hasNext()){
                    if(++points>2600000)throw invalid(field);
                    int time=number(j,field),hp=number(j,field);
                    if(time<=previous||time>=end||previous<0&&time!=from||hp<=0||hp>100)throw invalid(field);
                    previous=time;
                }
                j.endArray();
                if(previous<0||j.hasNext())throw invalid(field);
            }
            j.endArray();
        }
        j.endArray();
    }

    private void seerUnits(JsonReader j)throws IOException{
        String field="seerUnits";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),type=number(j,field);
            int actor=number(j,field),target=number(j,field);
            if(from<0||end<=from||end>86500000||type<0||type>6||actor<0||target<0&&
                    (target!=-1||type!=0&&type!=4))throw invalid(field);
            maxPlayer=Math.max(maxPlayer,Math.max(actor,target));
            for(int k=0;k<3;k++){
                int handle=number(j,field);
                if(handle<=0||handle>=16777215)throw invalid(field);
            }
            // A final Surge patch carries its own full duration, even if
            // the match ended while the patch was still fading.
            latestSeerEnd=Math.max(latestSeerEnd,type==4?from:end);
            int serial=number(j,field),value=number(j,field);
            if(serial<=0||value<0||value>=16777215||type==4&&(value<1||value>1000))throw invalid(field);
            int last=from;
            j.beginArray();
            if(!j.hasNext())throw invalid(field);
            while(j.hasNext()){
                int t=number(j,field),x=number(j,field),y=number(j,field),mask=number(j,field);
                if(++points>2600000||t<last||t>end||x<0||x>32768||y<0||y>32768||mask<0||mask>15)
                    throw invalid(field);
                last=t;
            }
            j.endArray();j.endArray();
        }
        j.endArray();
    }
    // Packet positions are absolute observations. The low four bits of
    // a replica point are the same vision mask as a hero frame.
    private void battleUnits(JsonReader j,String field)throws IOException {
        boolean replica=field.equals("replicas"),phase=field.equals("phases");
        int[] r=new int[phase?13:replica?10:8];
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            for(int i=0;i<r.length;i++)r[i]=number(j,field);
            int handle=r[phase?4:replica?5:3];
            if(r[0]<0||r[1]<=r[0]||r[1]>86500000||r[2]<0||r[2]>=32||
                    handle<=0||handle>=16777215)throw invalid(field);
            maxPlayer=Math.max(maxPlayer,r[2]);
            latestBattleUnitEnd=Math.max(latestBattleUnitEnd,r[1]);
            if(phase){
                if(r[3]<0||r[5]< -1||r[5]>=32||r[10]<0||r[10]>15)throw invalid(field);
                for(int i=6;i<=9;i++)if(r[i]<0||r[i]>32768)throw invalid(field);
                maxName=Math.max(maxName,r[3]);
                maxPlayer=Math.max(maxPlayer,r[5]);
            }else{
                if(replica){
                    if(r[3]<0||r[3]>=32||r[6]<=0||r[7]< -1)throw invalid(field);
                    maxPlayer=Math.max(maxPlayer,r[3]);
                    maxName=Math.max(maxName,r[7]);
                }else if(r[4]<=0||r[5]<=0||r[6]<0||r[6]>2||r[7]<0||r[7]>1)throw invalid(field);
                j.beginArray();
                int last=-1;
                while(j.hasNext()){
                    int t=number(j,field),x=number(j,field),y=number(j,field),state=number(j,field);
                    if(++points>2600000||last<0&&t!=r[0]||t<=last||t>=r[1]||
                            !relocatePoint(x,y)||state<0||state>(replica?3231:15))throw invalid(field);
                    last=t;
                }
                if(last<0)throw invalid(field);
                j.endArray();
            }
            if(j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }
    // A dead Spirit Bear can return with the same handle. Validate
    // independent, disjoint lifetimes for each controlling hero.
    private void spiritBears(JsonReader j)throws IOException {
        String field="spiritBears";
        int[] ends=new int[32];
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),slot=number(j,field),handle=number(j,field);
            if(slot<0||slot>=ends.length||from<ends[slot]||end<=from||end>86500000||
                    handle<=0||handle>=16777215)throw invalid(field);
            maxPlayer=Math.max(maxPlayer,slot);
            latestBearEnd=Math.max(latestBearEnd,end);
            ends[slot]=end;
            // The position stream may reuse a summon region. HP is required.
            for(int part=0;part<2;part++){
                j.beginArray();
                int previous=-1;
                while(j.hasNext()){
                    if(++points>2600000)throw invalid(field);
                    int time=number(j,field);
                    if(time<=previous||time>=end||previous<0&&time!=from)throw invalid(field);
                    previous=time;
                    if(part==0){
                        int x=number(j,field),y=number(j,field),mask=number(j,field);
                        if(x<=0||x>=32768||y<=0||y>=32768||mask<0||mask>15)throw invalid(field);
                    }else{
                        int hp=number(j,field);
                        if(hp<=0||hp>100)throw invalid(field);
                    }
                }
                if(part==1&&previous<0)throw invalid(field);
                j.endArray();
            }
            if(j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    private void dazzleProjection(JsonReader j)throws IOException {
        String field="dazzleProjection";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),actor=number(j,field);
            int body=number(j,field),soul=number(j,field),phase=number(j,field),normal=number(j,field);
            if(from<0||end<=from||end>86500000||actor<0||actor>=32||body<=0||body>=16777215||
                soul<=0||soul>=16777215||body==soul||phase<0||phase>2||normal<=0||normal>86500000)
                throw invalid(field);
            maxPlayer=Math.max(maxPlayer,actor);
            latestDazzleEnd=Math.max(latestDazzleEnd,end);
            pairedTrack(j,field,from,end);
            j.endArray();
        }
        j.endArray();
    }

    private void trackedDebuffs(JsonReader j,String field,int maxKind)throws IOException {
        boolean venom=field.equals("venomancerStates");
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kind=number(j,field);
            int target=number(j,field),actor=number(j,field),parent=number(j,field),serial=number(j,field);
            int duration=number(j,field),mask=number(j,field),sourceMask=number(j,field),copy=number(j,field);
            if(from<0||end<=from||end>86500000||kind<0||kind>maxKind||target<(venom&&copy==1&&kind<3?-1:0)||target>=32
                ||actor<0||actor>=32||actor==target||parent<=0||parent>=16777215||serial<0
                ||duration< -1||duration>86500000||mask<0||mask>15||sourceMask<0||sourceMask>15
                ||copy<0||copy>1)throw invalid(field);
            maxPlayer=Math.max(maxPlayer,Math.max(target,actor));
            if(venom)latestVenomEnd=Math.max(latestVenomEnd,end);
            else if(field.equals("brewStates"))latestBrewStateEnd=Math.max(latestBrewStateEnd,end);
            else latestSilencerEnd=Math.max(latestSilencerEnd,end);
            j.beginArray();
            int previous=from,observations=0;
            while(j.hasNext()){
                if(copy!=1||++points>2600000)throw invalid(field);
                int time=number(j,field),x=number(j,field),y=number(j,field),vis=number(j,field);
                if(time<previous||time>=end||x<=0||x>=32768||y<=0||y>=32768||vis<0||vis>15)
                    throw invalid(field);
                previous=time;observations++;
            }
            j.endArray();
            if(venom){
                int ability=number(j,field);
                if(ability<=0||ability>=16777215)throw invalid(field);
            }
            if(copy==1&&observations==0||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    private void earthSpiritStates(JsonReader j)throws IOException {
        final String field="earthSpiritStates";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kind=number(j,field);
            int target=number(j,field),actor=number(j,field),parent=number(j,field),serial=number(j,field);
            int nominal=number(j,field),mask=number(j,field),sourceMask=number(j,field),flags=number(j,field);
            boolean stone=kind==2&&(flags&4)!=0;
            if(from<0||end<=from||end>86500000||kind<0||kind>3
                    ||actor<0||actor>=32||parent<=0||parent>=16777215||serial<0
                    ||nominal<-1||nominal>86500000||mask<0||mask>15||sourceMask<0||sourceMask>15
                    ||flags<0||flags>7)throw invalid(field);
            if(stone){
                if(target!=-1||flags!=4)throw invalid(field);
            }else{
                if(target<0||target>=32)throw invalid(field);
                boolean ok=switch(kind){
                    case 0 -> flags==0&&target!=actor||flags==2&&target==actor;
                    case 1, 3 -> target!=actor&&(flags==0||flags==1);
                    case 2 -> flags==1&&target==actor||(flags==0||flags==2)&&target!=actor;
                    default -> false;
                };
                if(!ok)throw invalid(field);
            }
            maxPlayer=Math.max(maxPlayer,Math.max(actor,target));
            latestEarthSpiritEnd=Math.max(latestEarthSpiritEnd,end);
            j.beginArray();
            int previous=from,observations=0;
            while(j.hasNext()){
                if(!stone||++points>2600000)throw invalid(field);
                int time=number(j,field),x=number(j,field),y=number(j,field),vis=number(j,field);
                if(time<previous||time>=end||!relocatePoint(x,y)||vis<0||vis>15)throw invalid(field);
                previous=time;observations++;
            }
            j.endArray();
            if(stone&&observations==0||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    private void earthSpiritFlows(JsonReader j)throws IOException {
        final String field="earthSpiritFlows";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field),kind=number(j,field);
            int actor=number(j,field),handle=number(j,field),prepEnd=number(j,field),stoneAt=number(j,field);
            int outcome=number(j,field),mask=number(j,field);
            int x0=number(j,field),y0=number(j,field),x1=number(j,field),y1=number(j,field);
            if(from<0||end<=from||end>86500000||cast<0||kind<0||kind>2
                    ||actor<0||actor>=32||handle<=0||handle>=16777215||mask<0||mask>15)throw invalid(field);
            if(kind==0){
                if(prepEnd<from||prepEnd>end||(stoneAt!=-1&&(stoneAt<from||stoneAt>end))
                        ||outcome<0||outcome>4
                        ||!((x0==0&&y0==0)||relocatePoint(x0,y0))
                        ||(stoneAt<0?(x1!=0||y1!=0):!relocatePoint(x1,y1)))throw invalid(field);
            }else{
                if(prepEnd!=0||stoneAt!=0||(outcome!=0&&outcome!=1&&outcome!=4)
                        ||!relocatePoint(x0,y0)||!relocatePoint(x1,y1))throw invalid(field);
            }
            maxPlayer=Math.max(maxPlayer,actor);
            maxCast=Math.max(maxCast,cast);
            latestEarthSpiritEnd=Math.max(latestEarthSpiritEnd,end);
            j.beginArray();
            int previous=from-1,observations=0;
            while(j.hasNext()){
                if(++points>2600000)throw invalid(field);
                int time=number(j,field),x=number(j,field),y=number(j,field),vis=number(j,field);
                if(time<=previous||time>end||!relocatePoint(x,y)||vis<0||vis>15)throw invalid(field);
                previous=time;observations++;
            }
            j.endArray();
            if(observations==0||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
    }

    private void phoenixCues(JsonReader j)throws IOException {
        final String field="phoenixCues";
        j.beginArray();
        int rows=0;
        while(j.hasNext()){
            if(++facts>350000||++rows>20000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kind=number(j,field),cast=number(j,field);
            int actor=number(j,field),handle=number(j,field),normal=number(j,field),radius=number(j,field);
            int other=number(j,field),result=number(j,field);
            if(from<0||end<=from||end>86500000||kind<0||kind>5||cast< -1||cast<0&&kind!=1
                    ||actor<0||actor>=32||handle<=0||handle>=16777215||normal<0||normal>15000
                    ||radius<0||radius>4000||other< -1||other>=32||other==actor
                    ||other>=0&&(kind<2||kind==3)||result<0||result>3||kind!=0&&result!=0
                    ||((kind==0||kind==2)!=(normal>0))||radius==0&&(kind==2||kind==3||kind==4))
                throw invalid(field);
            maxPlayer=Math.max(maxPlayer,Math.max(actor,other));maxCast=Math.max(maxCast,cast);
            latestPhoenixEnd=Math.max(latestPhoenixEnd,end);
            j.beginArray();
            int previous=from-1,observations=0;
            while(j.hasNext()){
                if(++points>2600000)throw invalid(field);
                int time=number(j,field),x=number(j,field),y=number(j,field),vis=number(j,field);
                int a=number(j,field),b=number(j,field);
                if(time<=previous||time>=end||!relocatePoint(x,y)||vis<0||vis>15
                        ||!(kind==1?relocatePoint(a,b):kind==2?a>0&&b>=a&&b<=1000:a==0&&b==0))
                    throw invalid(field);
                previous=time;observations++;
            }
            j.endArray();
            if(observations==0||j.hasNext())throw invalid(field);
            j.endArray();
        }
        j.endArray();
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

    private void summonedUnits(JsonReader j,String field)throws IOException{
        final boolean tomb=field.equals("deathTombs"), plague=field.equals("plagueWards");
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),kindOrTick=number(j,field),actor=number(j,field);
            int handle=number(j,field),x=number(j,field),y=number(j,field),nominal=number(j,field);
            int unitMask=number(j,field),ownerMaskOrSerial=number(j,field);
            if(from<0||end<=from||end>86500000||actor<0||actor>=32
                    ||handle<=0||handle>=16777215||x<0||x>32768||y<0||y>32768
                    ||nominal< -1||nominal>86500000||unitMask<0||unitMask>15)
                throw invalid(field);
            if(plague){
                if(kindOrTick< -1||ownerMaskOrSerial<0||ownerMaskOrSerial>=16777215||
                   !relocatePoint(x,y)||kindOrTick<0&&ownerMaskOrSerial!=0)throw invalid(field);
                latestPlagueWardEnd=Math.max(latestPlagueWardEnd,end);
                maxCast=Math.max(maxCast,kindOrTick);
            }else if(tomb){
                if(kindOrTick<=0||ownerMaskOrSerial<=0||nominal<=0||!relocatePoint(x,y))throw invalid(field);
                latestTombEnd=Math.max(latestTombEnd,end);
            }else{
                if(kindOrTick<0||kindOrTick>1||ownerMaskOrSerial<0||ownerMaskOrSerial>15)throw invalid(field);
                latestWardEnd=Math.max(latestWardEnd,end);
            }
            maxPlayer=Math.max(maxPlayer,actor);
            int previous=from;
            j.beginArray();
            while(j.hasNext()){
                if(++points>2600000)throw invalid(field);
                int t=number(j,field),px=number(j,field),py=number(j,field),mask=number(j,field);
                if(t<previous||t>=end||px<0||px>32768||py<0||py>32768||mask<0||mask>15||(tomb||plague)&&!relocatePoint(px,py))throw invalid(field);
                previous=t;
            }
            j.endArray(); j.endArray();
        }
        j.endArray();
    }

    private static boolean relocatePoint(int x,int y){
        return x>0&&x<32768&&y>0&&y<32768;
    }
    private void relocates(JsonReader j)throws IOException{
        final String field="relocates";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field),phase=number(j,field);
            int actor=number(j,field),target=number(j,field);
            int ox=number(j,field),oy=number(j,field),dx=number(j,field),dy=number(j,field);
            int actorMask=number(j,field),targetMask=number(j,field),nominal=number(j,field),tick=number(j,field);
            int px=number(j,field),py=number(j,field),qx=number(j,field),qy=number(j,field);
            boolean live=phase==0||phase==2;
            if(from<0||end<=from||end>86500000||cast<0||phase<0||phase>3
                    ||actor<0||actor>=32||target< -1||target>=32||target==actor
                    ||!relocatePoint(ox,oy)||!relocatePoint(dx,dy)&&(phase!=0||dx!=0||dy!=0)
                    ||actorMask<0||actorMask>15||targetMask<0||targetMask>15||tick<0||tick>500000
                    ||(live?target!=-1||nominal<=0||nominal>12000:end!=from+1||nominal!=0)
                    ||(target<0?targetMask!=0||px!=0||py!=0||qx!=0||qy!=0:
                       !relocatePoint(px,py)||!relocatePoint(qx,qy))||j.hasNext())throw invalid(field);
            j.endArray();
            maxPlayer=Math.max(maxPlayer,Math.max(actor,target));
            maxCast=Math.max(maxCast,cast);
            latestRelocateEnd=Math.max(latestRelocateEnd,end);
        }
        j.endArray();
    }
    private void tideAnchors(JsonReader j)throws IOException{
        final String field="tideAnchors";
        j.beginArray();
        while(j.hasNext()){
            if(++facts>350000)throw invalid(field);
            j.beginArray();
            int from=number(j,field),end=number(j,field),cast=number(j,field),actor=number(j,field),
                target=number(j,field),handle=number(j,field),x=number(j,field),y=number(j,field),
                normal=number(j,field),anchorMask=number(j,field),targetMask=number(j,field);
            if(from<0||end<=from||end>86500000||cast< -1||actor<0||actor>=32||target<0||target>=32||target==actor
                    ||handle<=0||handle>=16777215||!relocatePoint(x,y)||normal<0||normal>86500000
                    ||anchorMask<0||anchorMask>15||targetMask<0||targetMask>15)
                throw invalid(field);
            if(cast>=0)maxCast=Math.max(maxCast,cast);
            maxPlayer=Math.max(maxPlayer,Math.max(actor,target));
            latestTideAnchorEnd=Math.max(latestTideAnchorEnd,end);
            int previous=from-1, samples=0;
            j.beginArray();
            while(j.hasNext()){
                if(++points>2600000)throw invalid(field);
                int t=number(j,field),px=number(j,field),py=number(j,field),mask=number(j,field),hp=number(j,field);
                if(t<=previous||t>=end||(samples==0&&t!=from)||!relocatePoint(px,py)||mask<0||mask>15||hp<1||hp>16)
                    throw invalid(field);
                previous=t;samples++;
            }
            j.endArray();
            if(samples==0||j.hasNext())throw invalid(field);
            j.endArray();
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
                        if(++names>16384||j.peek()!=JsonToken.STRING)throw invalid(field);
                        String key=j.nextString();
                        if(!key.matches("[a-z0-9_]{1,96}"))throw invalid(field);
                        if(key.equals("dota_item_rune"))runeName=names-1;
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
                case "regions": rows(j,field,16,27);break;
                case "flights": rows(j,field,17,22);break;
                case "channels": rows(j,field,7,12);break;
                case "moves": rows(j,field,9,12);break;
                case "connections": rows(j,field,10,10);break;
                case "ioTethers": ioTethers(j);break;
                case "heroMarks": rows(j,field,4,4);break;
                case "relocates": relocates(j);break;
                case "swaps": rows(j,field,8,8);break;
                case "silencerStates": case "venomancerStates": trackedDebuffs(j,field,3);break;
                case "earthSpiritStates": earthSpiritStates(j);break;
                case "earthSpiritFlows": earthSpiritFlows(j);break;
                case "phoenixCues": phoenixCues(j);break;
                case "brewStates": trackedDebuffs(j,field,2);break;
                case "baneStates": baneStates(j);break;
                case "spellSteals": case "fadeBolts": rubickEvents(j,field);break;
                case "sunders": sunders(j,field);break;
                case "windTargets": windTargets(j);break;
                case "brewSpirits": case "brewPulls": brewUnits(j,field);break;
                case "replicas": case "phases": case "remnants": battleUnits(j,field);break;
                case "seerUnits": seerUnits(j);break;
                case "spiritBears": spiritBears(j);break;
                case "dazzleProjection": dazzleProjection(j);break;
                case "medusaGaze": medusaGaze(j);break;
                case "ioSpirits": ioSpirits(j);break;
                case "deathWards": case "deathTombs": case "plagueWards": summonedUnits(j,field);break;
                case "tideAnchors": tideAnchors(j);break;
                case "links": rows(j,field,9,14);break;
                case "hits": rows(j,field,8,14);break;
                case "globals": rows(j,field,6,8);break;
                case "shields": rows(j,field,8,8);break;
                case "diagnostics": ReplayLibrary.inspectValue(j,2);break;
                default: throw invalid("battle."+field);
            }
        }
        j.endObject();
        if(runeBinding>=0&&runeBinding!=runeName)throw invalid("regions rune binding");
        if(!seen.containsAll(Arrays.asList("version","names","paths","life","casts","regions","flights",
                "channels","moves","links","hits","globals")))throw invalid("incomplete battle");
    }
}
