/**
 * Watch History Controller
 */

app.controller('WatchHistoryController', ['$scope', 'watchService', function($scope, watchService) {
  $scope.loading = true;
  $scope.history = [];

  $scope.loadHistory = function() {
    $scope.loading = true;
    watchService.getWatchHistory()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.history = res.data.data.history || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load history:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.calculatePercentage = function(lastPos, duration) {
    if (!duration || duration <= 0) return 0;
    var pct = Math.round((lastPos / duration) * 100);
    return Math.min(100, Math.max(0, pct));
  };

  $scope.formatDuration = function(seconds) {
    if (!seconds) return '00:00';
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  };

  $scope.loadHistory();
}]);
