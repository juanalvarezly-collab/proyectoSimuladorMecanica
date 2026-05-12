
//trasladar
document.addEventListener("DOMContentLoaded", () => {
    const ts = document.getElementById("my");

    ts.addEventListener("loadeddata", () => {
        ts.playbackRate = 0.6;
    });
});
let estado = 0;
let primera = document.getElementById("primera");
let textoOriginal = primera.innerText;

function animar() {
    let textoNuevo = "Los aceleradores de partículas se crearon en la década de 1930 para estudiar la estructura del núcleo atómico. Su función es acelerar partículas usando campos eléctricos y dirigirlas con campos magnéticos. Pueden ser lineales o circulares, como los del CERN, donde varios aceleradores trabajan en conjunto para alcanzar altas energías. El LHC utiliza protones obtenidos del hidrógeno, que son acelerados mediante campos eléctricos y organizados en grupos.Las cavidades de radiofrecuencia transfieren energía a las partículas para impulsarlas, mientras que el vacío evita colisiones con gases. Los imanes controlan la trayectoria y el enfoque del haz.Finalmente, las partículas colisionan y los detectores registran los resultados para su estudio.";

    primera.style.transform = "translateX(200px)";
    primera.style.opacity = "0";

    setTimeout(() => {
        if (estado === 0) {
            primera.innerText = textoNuevo;
            estado = 1;
        } else {
            primera.innerText = textoOriginal;
            estado = 0;
        }

        primera.style.transform = "translateX(-200px)";
    }, 600);

    setTimeout(() => {
        primera.style.transform = "translateX(0)";
        primera.style.opacity = "1";
    }, 1000);
}