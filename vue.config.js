module.exports = {
    productionSourceMap: false,
    pages: {
        index: {
            title: 'Karafa — Local-First Encrypted Markdown Notes',
            entry: 'src/main.js',
            template: 'public/index.html',
            filename: 'index.html',
        }
    },
    publicPath: process.env.NODE_ENV === 'production' ? '/karafa/' : '/',
};
