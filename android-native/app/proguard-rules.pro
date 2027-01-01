# Keep Kotlinx Serialization models
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keep,includedescriptorclasses class com.pookiemovies.nativeapp.data.**$$serializer { *; }
-keepclassmembers class com.pookiemovies.nativeapp.data.** {
    *** Companion;
}
