/**
 * Admin Video Upload & Management Controller
 */

app.controller('AdminVideosController', ['$scope', 'adminService', 'notifyService', function($scope, adminService, notifyService) {
  $scope.loading = true;
  $scope.uploading = false;
  $scope.uploadProgress = 0;
  $scope.videos = [];
  $scope.selectedFile = null;
  $scope.uploadType = 'course'; // 'course' or 'sample'
  $scope.sampleModule = 'claude-basic';
  $scope.sampleModulesList = [
    { slug: 'claude-basic', name: 'Module 1: Claude Basic' },
    { slug: 'claude-advanced', name: 'Module 2: Claude Advanced' },
    { slug: 'communication-with-ai', name: 'Module 3: Communication with AI' },
    { slug: 'generative-ai', name: 'Module 4: Generative AI' },
    { slug: 'ai-for-students', name: 'Module 5: AI for Students' },
    { slug: 'marketing-with-ai', name: 'Module 6: Marketing with AI' }
  ];

  $scope.loadVideos = function() {
    $scope.loading = true;
    adminService.getVideos()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.videos = res.data.data.videos || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load videos:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.onFileSelected = function(files) {
    if (files && files.length > 0) {
      $scope.$apply(function() {
        $scope.selectedFile = files[0];
      });
    }
  };

  $scope.uploadVideo = function() {
    if (!$scope.selectedFile) {
      notifyService.error('කරුණාකර Upload කිරීමට Video ගොනුවක් තෝරන්න.');
      return;
    }

    $scope.uploading = true;
    $scope.uploadProgress = 0;

    var uploadPromise = ($scope.uploadType === 'sample')
      ? adminService.uploadSampleVideo($scope.selectedFile, $scope.sampleModule, function(percent) {
          $scope.$apply(function() { $scope.uploadProgress = percent; });
        })
      : adminService.uploadVideo($scope.selectedFile, function(percent) {
          $scope.$apply(function() { $scope.uploadProgress = percent; });
        });

    uploadPromise
      .then(function(res) {
        notifyService.success(res.data.message || 'වීඩියෝව සාර්ථකව Upload කරන ලදි!');
        $scope.selectedFile = null;
        var fileInput = document.getElementById('video-file-input');
        if (fileInput) fileInput.value = '';
        $scope.loadVideos();
      })
      .catch(function(err) {
        var msg = (err.data && err.data.message) ? err.data.message : 'වීඩියෝව Upload කිරීමට නොහැකි විය.';
        notifyService.error(msg);
      })
      .finally(function() {
        $scope.uploading = false;
        $scope.uploadProgress = 0;
      });
  };

  $scope.deleteVideo = function(video) {
    if (confirm('මෙම Video ගොනුව (' + video.filename + ') සර්වරයෙන් සම්පූර්ණයෙන්ම ඉවත් කිරීමට ඔබට සහතිකද?')) {
      adminService.deleteVideo(video.filename + '?folder=' + encodeURIComponent(video.folder || 'videos'))
        .then(function(res) {
          notifyService.success(res.data.message || 'වීඩියෝ ගොනුව සාර්ථකව ඉවත් කරන ලදි.');
          $scope.loadVideos();
        })
        .catch(function(err) {
          notifyService.error('වීඩියෝව ඉවත් කිරීමට නොහැකි විය.');
        });
    }
  };

  $scope.loadVideos();
}]);
