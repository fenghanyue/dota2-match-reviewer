package io.github.fenghanyue.dotareplay;

import skadistats.clarity.model.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Subscribe to raw Clarity entity classes and particle creation names independently of the roster. */
final class BattleEntityEvents {
    final BattleRoute<Created> created;
    final BattleRoute<Deleted> deleted;
    final BattleRoute<Updated> updated;
    final BattleRoute<Resource> resource;
    BattleEntityEvents(BattleRegistry registry){
        created=new BattleRoute<>(registry,"created");
        deleted=new BattleRoute<>(registry,"deleted");
        updated=new BattleRoute<>(registry,"updated");
        resource=new BattleRoute<>(registry,"resource");
    }
    interface Created{ void receive(String type,Entity e); }
    void created(String sourceKey, String type,Entity e){
        var listener=created.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                listener.handle.receive(type,e);
        }
    }

    interface Deleted{ void receive(Entity e); }
    void deleted(String sourceKey, Entity e){
        var listener=deleted.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                listener.handle.receive(e);
        }
    }

    interface Updated{ void receive(Entity e,FieldPath[] paths,int count); }
    void updated(String sourceKey, Entity e,FieldPath[] paths,int count){
        var listener=updated.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                listener.handle.receive(e,paths,count);
        }
    }

    interface Resource{ void receive(String res,int owner); }
    void resource(String sourceKey, String res,int owner){
        var listener=resource.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                listener.handle.receive(res,owner);
        }
    }
}
