/**
 * Course Details & Lesson Listing Controller
 */

app.controller('CourseDetailController', ['$scope', '$routeParams', 'courseService', function($scope, $routeParams, courseService) {
  $scope.loading = true;
  $scope.course = null;
  $scope.lessons = [];
  var courseId = $routeParams.id;

  $scope.loadCourse = function() {
    $scope.loading = true;
    courseService.getCourseDetails(courseId)
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.course = res.data.data.course;
          $scope.lessons = res.data.data.lessons || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load course details:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.formatDuration = function(seconds) {
    if (!seconds) return '00:00';
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  };

  $scope.loadCourse();
}]);
