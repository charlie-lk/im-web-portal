let videolist = document.querySelectorAll('.sidebar__post .sidebar__post-list .video-list');

videolist.forEach(function(vid){
    vid.onclick = function (){
        let src = vid.getAttribute('data-image');
        document.querySelector('.imaeg-preview').src=src;
    };
});