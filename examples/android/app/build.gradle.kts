plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.example.liquidglasspilldemo"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.example.liquidglasspilldemo"
        minSdk = 21
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets.getByName("main") {
        // 直接编译仓库根目录 dist/ 下的单文件组件，生成物无需复制
        java.srcDir("../../../dist")
    }
}