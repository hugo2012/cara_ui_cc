sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter"
], function (Controller, JSONModel, Filter, FilterOperator, Sorter) {
	"use strict";
	var _aStoredData = null; // Refer to all img node
	var helperContext = {
		_getMapObject: function (array) {
			var mapObject = {};
			var result = [];
			var index = 0;
			array.forEach(function (a) {
				// Loop all property emptied the property which type is object, do not render object as tree node when in the last node
				for (let property in a) {
					if (typeof a[property] === 'object' && a[property] !== null) {
						a[property] = null;
					}
				}
				if (!a.ImgPath) return;

				let aComponent = a.ImgPath.split('->');
				let parentPath = "";
				let tempIndex = index;
				aComponent.forEach(function (sComponent, i) {
					let currentPath = parentPath + "->" + aComponent[i];
					if (mapObject[currentPath]) {
						// mapObject[currentPath].indices.push(tempIndex);
					} else {
						if (i !== (aComponent.length - 1)) {
							mapObject[currentPath] = {};
						} else {
							mapObject[currentPath] = a; // Last node will contain data content
						}

						mapObject[currentPath].path = currentPath;
						mapObject[currentPath].Parent = aComponent[i];
						mapObject[currentPath].component = a.component;
						// mapObject[currentPath].indices = [tempIndex];
						// mapObject[currentPath].__metadata = undefined;
						// mapObject[currentPath].LastChangedAt = undefined;

					}

					if (parentPath) { // This is children path
						/* Init parent path */
						mapObject[parentPath] = mapObject[parentPath] || {};
						mapObject[parentPath].items = mapObject[parentPath].items || [];

						mapObject[parentPath].items.push(mapObject[currentPath]);
						mapObject[currentPath].rootComponent = mapObject[parentPath].rootComponent;

						// Remove duplicate entries, it point to same object
						mapObject[parentPath].items = helperContext._getNonDuplicateEntry(mapObject[parentPath].items);
					} else { // This is root path
						result.push(mapObject[currentPath]);
						mapObject[currentPath].rootComponent = a.Mod;
					}
					parentPath = currentPath;
				});
				index++;
			});

			return helperContext._getNonDuplicateEntry(result);
		},
		_getNonDuplicateEntry: function (aEntry) { // Get non duplicate entries folowing by path
			var oSeen = {};
			var aRet = [];
			for (let i in aEntry) {
				if (!oSeen.hasOwnProperty(aEntry[i].path)) {
					oSeen[aEntry[i].path] = true;
					aRet.push(aEntry[i]);
				}
			}
			return aRet;
		},

		/* Expose to outside */
		promiseGetAllImgMaster: function (oQueryParam = {}) {
			let that = this;
			return new Promise((resolve, reject) => {
				that.getService().getAllConfig(oQueryParam).then(
					(aData) => {
						if (!Object.keys(oQueryParam).length) {
							_aStoredData = aData;
						}
						resolve(aData);
					},
					(oError) => {
						reject(oError);
					}
				);
			});
		},

		/* Expose to outside */
		promiseGetTreeDataImgMaster: function (resolve, reject) {
			var that = this;
			return new Promise((resolve, reject) => {
				helperContext.promiseGetAllImgMaster.call(that).then(
					function (aImgMaster) {
						// Resolve
						var aTreeDataImgMaster = helperContext._getMapObject(aImgMaster);
						resolve({
							treeData: aTreeDataImgMaster,
							rawData: aImgMaster
						});
					},
					function () {
						// Reject
						reject();
					}
				)
			});
		},

		checkImgMasterExist: function (sImgMaster) {
			if (!_aStoredData) {
				return null;
			}

			return _aStoredData.filter(function (oData) {
				return oData.ImgPath === sImgMaster
			}).length > 0;
		},

		getImgMaster: function (sImgMaster) {
			if (!_aStoredData) {
				return null;
			}

			var aImgMaster = _aStoredData.filter(function (oData) {
				return oData.ImgPath === sImgMaster
			});
			if (aImgMaster.length > 0) {
				return aImgMaster[0];
			} else {
				return null;
			}
		},

		getRawStoredData: function () {
			return _aStoredData;
		}

	}

	return helperContext;
});