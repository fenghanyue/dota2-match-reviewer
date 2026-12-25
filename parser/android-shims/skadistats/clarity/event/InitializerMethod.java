package skadistats.clarity.event;

import skadistats.clarity.processor.runner.Context;

import java.lang.annotation.Annotation;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;

/**
 * A method marked with {@link Initializer}, bound to its processor instance.
 */
public final class InitializerMethod extends AbstractInvocationPoint<Initializer> {

    private Object processor;
    private Context context;

    public InitializerMethod(Initializer annotation, Class<?> processorClass, Method method, UsagePointMarker marker) {
        super(annotation, processorClass, method, marker);
    }

    @Override
    public Class<? extends Annotation> getUsagePointClass() {
        return annotation.value();
    }

    @Override
    public void bind(Context ctx) throws IllegalAccessException {
        log.debug("bind %s to context", method);
        method.setAccessible(true);
        processor=ctx.getProcessor(processorClass);
        var types=method.getParameterTypes();
        context=types.length>0&&types[0].isAssignableFrom(Context.class)?ctx:null;
    }

    public void invoke(Object... args) throws Throwable {
        if(context!=null){
            Object[] actual = new Object[1+args.length];
            actual[0]=context;
            System.arraycopy(args,0,actual,1,args.length);
            args=actual;
        }
        try {method.invoke(processor,args);} catch(InvocationTargetException e){throw e.getCause();}
    }
}
