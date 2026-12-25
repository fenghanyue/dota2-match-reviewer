package skadistats.clarity.event;

import skadistats.clarity.processor.runner.Context;

import java.lang.annotation.Annotation;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;
import java.lang.reflect.Method;

/**
 * Base class for usage points whose method is bound to a processor instance: {@link EventListener} and {@link InitializerMethod}.
 * Handler methods may take a leading {@link Context}, followed by the parameters of the nested {@code Listener} method.
 */
public abstract sealed class AbstractInvocationPoint<A extends Annotation> extends UsagePoint<A> implements InvocationPoint<A>
        permits EventListener, InitializerMethod {

    public AbstractInvocationPoint(A annotation, Class<?> processorClass, Method method, UsagePointMarker marker) {
        super(annotation, processorClass, method, marker);
    }

    public void setFilter(Object filter) {
        var contract = EventContractDiscovery.discover(annotation.annotationType());
        if (!contract.hasFilter()) {
            throw new IllegalStateException(
                    "annotation " + annotation.annotationType().getName() + " has no nested Filter SAM"
            );
        }
        if (this instanceof EventListener) {
            ((EventListener<?>) this).setFilterSam(filter);
        }
    }

    private boolean hasContextParameter() {
        var parameterTypes = method.getParameterTypes();
        if (parameterTypes.length == 0) {
            return false;
        }
        return parameterTypes[0].isAssignableFrom(Context.class);
    }

    @Override
    public void bind(Context ctx) throws IllegalAccessException {
        log.debug("bind %s to context", method);
        method.setAccessible(true);
        var processor=ctx.getProcessor(processorClass);
        if (this instanceof EventListener) {
            var contract=EventContractDiscovery.discover(annotation.annotationType());
            if (contract.hasListener()) {
                boolean withContext=hasContextParameter();
                var samClass=contract.listenerClass();
                var sam=Proxy.newProxyInstance(samClass.getClassLoader(), new Class<?>[] {samClass}, (proxy,called,args)->{
                    if (called.getDeclaringClass()==Object.class) {
                        switch(called.getName()) {
                          case "hashCode": return System.identityHashCode(proxy);
                          case "equals": return proxy==args[0];
                          default: return samClass.getName();
                        }
                    }
                    try {
                        if(!withContext) return method.invoke(processor,args);
                        Object[] actual = new Object[1+(args==null?0:args.length)];
                        actual[0]=ctx;
                        if(args!=null) System.arraycopy(args,0,actual,1,args.length);
                        return method.invoke(processor,actual);
                    } catch (InvocationTargetException ex) { throw ex.getCause(); }
                });
                ((EventListener<?>)this).setListenerSam(sam);
            }
        }
    }
}
