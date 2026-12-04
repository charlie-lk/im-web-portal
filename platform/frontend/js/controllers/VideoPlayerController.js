/**
 * Video Player & Playback Progress Tracking Controller
 */

app.controller('VideoPlayerController', [
  '$scope', '$routeParams', '$location', '$interval', 'courseService', 'watchService', 'authService', 'notifyService', 'API_URL',
  function($scope, $routeParams, $location, $interval, courseService, watchService, authService, notifyService, API_URL) {
    
    $scope.loading = true;
    $scope.lesson = null;
    $scope.playlist = [];
    $scope.userProgress = { last_position_seconds: 0, completed: 0 };
    $scope.videoStreamUrl = '';
    $scope.resumedPositionNotice = false;

    var lessonId = $routeParams.id;
    var saveInterval = null;
    var videoElem = null;

    $scope.loadLesson = function() {
      $scope.loading = true;
      courseService.getLessonById(lessonId)
        .then(function(res) {
          if (res.data && res.data.data) {
            $scope.lesson = res.data.data.lesson;
            $scope.playlist = res.data.data.playlist || [];
            $scope.userProgress = res.data.data.userProgress || { last_position_seconds: 0, completed: 0 };

            var token = authService.getToken();
            $scope.videoStreamUrl = API_URL + '/videos/stream/' + lessonId + '?token=' + encodeURIComponent(token);

            // Wait for DOM to attach events to video element
            setTimeout(initVideoEvents, 200);
          }
        })
        .catch(function(err) {
          console.error('Failed to load lesson:', err);
          notifyService.error('පාඩම ලබා ගැනීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න.');
          $location.path('/courses');
        })
        .finally(function() {
          $scope.loading = false;
        });
    };

    function initVideoEvents() {
      videoElem = document.getElementById('edu-video-player');
      if (!videoElem) return;

      // 1. Resume from saved position on metadata loaded
      videoElem.onloadedmetadata = function() {
        if ($scope.userProgress && $scope.userProgress.last_position_seconds > 0) {
          var resumeSec = $scope.userProgress.last_position_seconds;
          // Only restore if not already completed and within valid duration
          if (resumeSec < videoElem.duration - 5) {
            videoElem.currentTime = resumeSec;
            $scope.$apply(function() {
              $scope.resumedPositionNotice = true;
            });
            setTimeout(function() {
              $scope.$apply(function() {
                $scope.resumedPositionNotice = false;
              });
            }, 4000);
          }
        }
      };

      // 2. Save on pause
      videoElem.onpause = function() {
        saveCurrentProgress();
      };

      // 3. Save on ended (completed)
      videoElem.onended = function() {
        saveCurrentProgress(true);
      };

      // 4. Periodic progress autosave (every 5 seconds while playing)
      if (saveInterval) $interval.cancel(saveInterval);
      saveInterval = $interval(function() {
        if (videoElem && !videoElem.paused && !videoElem.ended) {
          saveCurrentProgress();
        }
      }, 5000);
    }

    function saveCurrentProgress(isEnded) {
      if (!videoElem || !videoElem.duration) return;

      var currentPos = Math.floor(videoElem.currentTime);
      var duration = Math.floor(videoElem.duration);

      if (currentPos <= 0 && !isEnded) return;

      watchService.saveProgress(lessonId, currentPos, duration)
        .then(function(res) {
          if (res.data && res.data.data) {
            $scope.userProgress.last_position_seconds = currentPos;
            if (res.data.data.completed) {
              $scope.userProgress.completed = 1;
            }
          }
        })
        .catch(function(err) {
          console.warn('Failed to save watch progress:', err);
        });
    }

    // Save final progress on route exit or page refresh
    $scope.$on('$destroy', function() {
      if (saveInterval) $interval.cancel(saveInterval);
      if (videoElem) {
        saveCurrentProgress();
      }
    });

    window.addEventListener('beforeunload', function() {
      if (videoElem) {
        saveCurrentProgress();
      }
    });

    // Playlist Navigation Helpers
    $scope.getPrevLesson = function() {
      for (var i = 0; i < $scope.playlist.length; i++) {
        if ($scope.playlist[i].id == lessonId && i > 0) {
          return $scope.playlist[i - 1];
        }
      }
      return null;
    };

    $scope.getNextLesson = function() {
      for (var i = 0; i < $scope.playlist.length; i++) {
        if ($scope.playlist[i].id == lessonId && i < $scope.playlist.length - 1) {
          return $scope.playlist[i + 1];
        }
      }
      return null;
    };

    $scope.goToLesson = function(item) {
      if (item && item.id != lessonId) {
        saveCurrentProgress();
        $location.path('/lessons/' + item.id);
      }
    };

    $scope.formatDuration = function(seconds) {
      if (!seconds) return '00:00';
      var mins = Math.floor(seconds / 60);
      var secs = seconds % 60;
      return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
    };

    $scope.loadLesson();
  }
]);
