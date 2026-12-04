/**
 * Course Preview / Free Sample Lessons Controller
 * 
 * Provides an interactive preview experience for the complete 6-module AI masterclass.
 * Allows unauthenticated visitors and students to watch free sample video lessons,
 * view the full 6-module curriculum, and track sample lesson completion with a registration CTA.
 */

app.controller('CoursesController', [
  '$scope', '$location', '$sce', 'courseService', 'API_URL',
  function($scope, $location, $sce, courseService, API_URL) {
    
    $scope.loading = true;
    $scope.course = null;
    $scope.modules = [];
    $scope.sampleLessons = [];
    $scope.activeSampleLesson = null;
    $scope.activeModule = null;
    $scope.videoCompleted = false;
    $scope.completedLessons = {};
    $scope.openModules = {};
    $scope.videoPlaying = false;
    $scope.activeVideoUrl = null;

    var videoElem = null;

    // Load Course Preview Data
    $scope.loadPreview = function() {
      $scope.loading = true;
      courseService.getCoursePreview()
        .then(function(res) {
          if (res.data && res.data.data) {
            var data = res.data.data;
            $scope.course = data.course;
            $scope.modules = data.modules || [];
            $scope.sampleLessons = data.sampleLessons || [];

            // Expand all modules by default for easy curriculum browsing
            $scope.modules.forEach(function(m, idx) {
              $scope.openModules[m.id] = true;
            });

            // Automatically set first sample lesson as ready if available
            if ($scope.sampleLessons.length > 0) {
              var firstSample = $scope.sampleLessons[0];
              var mod = $scope.modules.find(function(m) { return m.id === firstSample.module_id; });
              $scope.selectSampleLesson(firstSample, mod, false);
            }
          }
        })
        .catch(function(err) {
          console.error('Error fetching course preview:', err);
        })
        .finally(function() {
          $scope.loading = false;
        });
    };

    // Select and Play a Free Sample Lesson
    $scope.selectSampleLesson = function(lesson, module, autoPlay) {
      if (!lesson || !lesson.is_sample) return;

      if (autoPlay === undefined) {
        autoPlay = true;
      }

      $scope.activeSampleLesson = lesson;
      $scope.activeModule = module || $scope.modules.find(function(m) { return m.id === lesson.module_id || m.id === lesson.course_id; });
      $scope.videoCompleted = !!$scope.completedLessons[lesson.id];

      var streamUrl = API_URL + '/videos/preview/' + lesson.id;
      $scope.activeVideoUrl = $sce.trustAsResourceUrl(streamUrl);

      // Attach DOM video event listeners
      setTimeout(function() {
        videoElem = document.getElementById('preview-sample-video');
        if (videoElem) {
          // Reset listener to avoid multiple fires
          videoElem.onended = function() {
            $scope.$apply(function() {
              $scope.videoCompleted = true;
              if ($scope.activeSampleLesson) {
                $scope.completedLessons[$scope.activeSampleLesson.id] = true;
              }
            });
          };

          videoElem.onplay = function() {
            $scope.$apply(function() {
              $scope.videoPlaying = true;
            });
          };

          videoElem.onpause = function() {
            $scope.$apply(function() {
              $scope.videoPlaying = false;
            });
          };

          if (autoPlay) {
            videoElem.currentTime = 0;
            videoElem.play().catch(function(e) {
              console.log('Autoplay deferred by browser policy:', e);
            });

            // Smooth scroll down to video player container
            var playerContainer = document.getElementById('preview-player-container');
            if (playerContainer) {
              playerContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }
      }, 150);
    };

    // Replay active video
    $scope.replayVideo = function() {
      $scope.videoCompleted = false;
      if (videoElem) {
        videoElem.currentTime = 0;
        videoElem.play().catch(function(e) { console.log(e); });
      }
    };

    // Toggle Module Accordion
    $scope.toggleModule = function(moduleId) {
      $scope.openModules[moduleId] = !$scope.openModules[moduleId];
    };

    // Expand / Collapse All
    $scope.toggleAllModules = function(expand) {
      $scope.modules.forEach(function(m) {
        $scope.openModules[m.id] = expand;
      });
    };

    // Navigate to student registration
    $scope.goToRegister = function() {
      $location.path('/student/register');
    };

    // Navigate to student login
    $scope.goToLogin = function() {
      $location.path('/student/login');
    };

    // Format Seconds to Minutes/Seconds string
    $scope.formatDuration = function(seconds) {
      if (!seconds || isNaN(seconds)) return '0:00';
      var mins = Math.floor(seconds / 60);
      var secs = seconds % 60;
      return mins + ':' + (secs < 10 ? '0' : '') + secs;
    };

    // Format Total Duration to Hours & Minutes
    $scope.formatTotalDuration = function(seconds) {
      if (!seconds || isNaN(seconds)) return '0 min';
      var hours = Math.floor(seconds / 3600);
      var mins = Math.round((seconds % 3600) / 60);
      if (hours > 0) {
        return hours + ' hr ' + mins + ' min';
      }
      return mins + ' min';
    };

    // Initialize
    $scope.loadPreview();
  }
]);
