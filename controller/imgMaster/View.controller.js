sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/Fragment",
	"sap/m/MessageToast",
	'sap/ui/export/Spreadsheet',
	"sap/m/Dialog",
	"sap/m/Button",

	"../modules/TableSortFilterPopup",
	"../modules/ImgMasterHelper",
	"../modules/TableZoomManager",
	"../modules/Base",
//	"../../controls/xlsx"
	 "../../controls/sheetjs/xlsx"	
], function (Controller, JSONModel, Filter, FilterOperator, Fragment, MessageToast,
	Spreadsheet, Dialog, Button, TableSortFilterPopup, ImgMasterHelper, TableZoomManager, Base, xlsx) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.imgMaster.View", {
		tableSortFilter: TableSortFilterPopup,
		customTableZoomManager: new TableZoomManager(),

		/* =========================================================== */
		/* lifecycle methods                                           */
		/* =========================================================== */

		onInit: function () {
			Base.prototype.onInit.apply(this);

			var oJsonModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(oJsonModel, "detailModel");
			this.getOwnerComponent().setModel(new JSONModel(), "imgMasterModel");
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			let that = this;
			this.componentListRefMap = {};
			this.fillComponentFilter();
			this.fillProcessTableFilter();
			this.initRowAction();
			this.fillConfigTable()
			this.byId("imgMenuTable").removeSelectionInterval(0, 1000);
			this.customTableFilterManager.init(this.byId("imgMenuTable").getBinding("rows"));
		},

		/* =========================================================== */
		/* event handlers                                              */
		/* =========================================================== */

		onFilterBarFilterChange: function (oEvent) {
			this.fillConfigTable();
			this.byId("searchField").setValue("");
			this.onSearch();
			this.tableSortFilter.onClear();
			this.byId("rbgDecativate").setSelectedIndex(0);
			this.byId("rbgDecativate").fireSelect({
				selectedIndex: 0
			});
		},

		onDeleteBtnPressed: function () {
			this.oBusyDialog = new sap.m.BusyDialog({});
			this.oBusyDialog.open();
			var selectedItems = this.getView().byId("imgMenuTable").getSelectedIndices();
			var depPos = [];
			new Promise((resolve) => {
				var selItems = this.getView().getModel("detailModel").getData().results;
				var successCount = 0,
					errorCount = 0;
				var errorItems = [];
				for (var i = 0; i < selectedItems.length; i++) {
					var requestPayload = selItems[selectedItems[i]];
					requestPayload.Flag = true;
					requestPayload.__metadata = undefined;
					this.getService().updateConfig(requestPayload).then(
						function (response) {
							successCount++;
							if ((successCount + errorCount) === selectedItems.length) {
								resolve({
									successCount: successCount,
									errorItems: errorItems
								});
							}
						},
						function (oError) {
							var err = JSON.parse(oError.responseText),
								arr = err.error.message.value.split(" ");
							for (var j = 1; j < arr.length; j++) {
								depPos.push(arr[j]);
							}
							errorCount++;
							errorItems.push(selectedItems[i]);
							if ((successCount + errorCount) === selectedItems.length) {
								resolve({
									successCount: successCount,
									errorItems: errorItems
								});
							}
						}
					);
				}
			}).then(async function (oData) {
				await this.fillConfigTable();
				// if ((successCount + errorCount) === selectedItems.length) {
				this.oBusyDialog.close();

				// Remove callback
				let successCount = 0;
				let errorCount = 0;
				let aErrorItem = [];
				var selItems = this.getView().getModel("detailModel").getData().results;
				for (var i = 0; i < selectedItems.length; i++) {
					if (selItems[selectedItems[i]].Flag === false) {
						errorCount++;
						aErrorItem.push(selectedItems[i]);
					} else {
						successCount++;
					}

				}
				if (successCount) {
					sap.m.MessageBox.success("Record De activated Successfully!", {
						icon: sap.m.MessageBox.Icon.SUCCESS,
						title: "Success",
						initialFocus: null
					});
				}

				if (errorCount) {
					var sResponsivePaddingClasses = "sapUiResponsivePadding--header sapUiResponsivePadding--content sapUiResponsivePadding--footer";
					var resPos = "";
					var resArrLen = depPos.length > 10 ? 10 : depPos.length;
					for (var i = 0; i < resArrLen; i++) {
						resPos = resPos + "<li>" + depPos[i] + "</li>";
					}
					sap.m.MessageBox.error(("De activation Failed , this node is assigned to process"), {
						icon: sap.m.MessageBox.Icon.ERROR,
						title: "Dependencies Found",
						initialFocus: null,
						details: "<p><strong>Dependent Processes are:-</strong></p>" +
							"<ul>" +
							resPos +
							"</ul>" +
							"<p>Please Use the Release Tab to avoid dependencies.",
						contentWidth: "100px",
						styleClass: sResponsivePaddingClasses
					});
				} else if (oData.errorItems.length) {
					sap.m.MessageBox.error(("Error while de activating these line items: " + oData.errorItems.join(",")), {
						icon: sap.m.MessageBox.Icon.ERROR,
						title: "Error",
						initialFocus: null
					});
				}
				this.getView().byId("imgMenuTable").clearSelection();
				// }
			}.bind(this));
		},

		onReactBtnPressed: function (oEvent) {
			this.oBusyDialog = new sap.m.BusyDialog({});
			this.oBusyDialog.open();
			var oTable = this.getView().byId("imgMenuTable");
			//var selectedItems = this.getView().byId("imgMenuTable").getSelectedIndices();
			var selectedItems = [];
			for (var i = 0; i < oTable.getBinding('rows').getAllCurrentContexts().length; i++) {
				selectedItems.push(parseInt(oTable.getBinding('rows').getAllCurrentContexts()[i].getPath().split("/")[
					2]));
			}
			var depPos = [];
			new Promise((resolve) => {
				var selItems = this.getView().getModel("detailModel").getData().results;
				var successCount = 0,
					errorCount = 0;
				var errorItems = [];
				for (var i = 0; i < selectedItems.length; i++) {
					var requestPayload = selItems[selectedItems[i]];
					requestPayload.Flag = false;
					requestPayload.__metadata = undefined;
					this.getService().updateConfig(requestPayload).then(
						function (response) {
							successCount++;
							if ((successCount + errorCount) === selectedItems.length) {
								resolve({
									successCount: successCount,
									errorItems: errorItems
								});
							}
						},
						function (oError) {
							var err = JSON.parse(oError.responseText),
								arr = err.error.message.value.split(" ");
							for (var j = 1; j < arr.length; j++) {
								depPos.push(arr[j]);
							}
							errorCount++;
							errorItems.push(selectedItems[i]);
							if ((successCount + errorCount) === selectedItems.length) {
								resolve({
									successCount: successCount,
									errorItems: errorItems
								});
							}
						}
					);
				}
			}).then(async function (oData) {
				await this.fillConfigTable();
				// if ((successCount + errorCount) === selectedItems.length) {
				this.oBusyDialog.close();

				// Remove callback
				let successCount = 0;
				let errorCount = 0;
				let aErrorItem = [];
				var selItems = this.getView().getModel("detailModel").getData().results;
				for (var i = 0; i < selectedItems.length; i++) {
					if (selItems[selectedItems[i]].Flag === true) {
						errorCount++;
						aErrorItem.push(selectedItems[i]);
					} else {
						successCount++;
					}

				}
				if (successCount) {
					sap.m.MessageBox.success("Record Re activated Successfully!", {
						icon: sap.m.MessageBox.Icon.SUCCESS,
						title: "Success",
						initialFocus: null
					});
				}

				if (errorCount) {
					sap.m.MessageBox.error("Re activated Failed!", {
						icon: sap.m.MessageBox.Icon.error,
						title: "Error",
						initialFocus: null
					});
				} else if (oData.errorItems.length) {
					sap.m.MessageBox.error(("Error while re activating these line items: " + oData.errorItems.join(",")), {
						icon: sap.m.MessageBox.Icon.error,
						title: "Error",
						initialFocus: null
					});
				}
				this.getView().byId("imgMenuTable").clearSelection();
				// }
			}.bind(this));
		},
		onCreateBtnPressed: function () {
			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/details", {});
			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/screenNavigationDetails", {
				displayScreen: "create",
				isImgEditable: true
			});
			// this.getOwnerComponent().getRouter().navTo("Detail");
			this.navTo("ImgMaster", "create");
		},
		onExportToExcel: function (oEvent) {

			var aCols, oRowBinding, oSettings, oSheet, oTable;
			aCols = this._getColumnConfig();
			oTable = this.getView().byId('imgMenuTable');

			if (oTable.getSelectedIndices().length) {
				// Process export data
				let aData = [];
				let aTableContext = oTable.getBinding('rows').getAllCurrentContexts();
				for (let sIndex in aTableContext) {
					if (oTable.getSelectedIndices().includes(parseInt(sIndex))) {
						aData.push(aTableContext[sIndex].getObject());
					}
				}

				oSettings = {
					workbook: {
						columns: aCols,
						hierarchyLevel: 'Level'
					},
					dataSource: aData,
					fileName: "IMG_Master_Report_" + new Date(),
					worker: false
				}
			} else {
				let aData = [];
				let aTableContext = oTable.getBinding('rows').getAllCurrentContexts();
				for (let sIndex in aTableContext) {
					aData.push(aTableContext[sIndex].getObject());
				}

				oSettings = {
					workbook: {
						columns: aCols,
						hierarchyLevel: 'Level'
					},
					dataSource: aData,
					fileName: "IMG_Master_Report_" + new Date(),
					worker: false
				}
			}

			oSheet = new Spreadsheet(oSettings);
			oSheet.build().finally(function () {
				oSheet.destroy();
			});

		},
		onApproveDialogPress: function () {
			if (this._checkForConflict()) {
				var sResponsivePaddingClasses = "sapUiResponsivePadding--header sapUiResponsivePadding--content sapUiResponsivePadding--footer";
				sap.m.MessageBox.error("Unable to Deactivate Node(s)!", {
					title: "Conflicts Found",
					id: "conflictMsgId",
					details: "<p><strong>Selected list contains Deactivated Nodes</strong></p>" +
						"<ul>" +
						"<li>Unselect Deactivated nodes</li>" +
						"<li>And please <em>Try</em> again</li>" +
						"</ul>",
					contentWidth: "100px",
					styleClass: sResponsivePaddingClasses
				});
			} else {
				if (!this.oApproveDialog) {
					this.oApproveDialog = new Dialog({
						type: sap.m.DialogType.Message,
						title: "Confirm",
						content: new sap.m.Text({
							text: "Do you want to Deactivate this record?"
						}),
						beginButton: new Button({
							type: sap.m.ButtonType.Emphasized,
							text: "Yes",
							press: function () {
								this.oApproveDialog.close();
								this.onDeleteBtnPressed();
							}.bind(this)
						}),
						endButton: new Button({
							text: "No",
							press: function () {
								this.oApproveDialog.close();
							}.bind(this)
						})
					});
				}
				this.oApproveDialog.open();
			}
		},
		onRowSelectionChange: function (event) {
			if (event.getSource().getSelectedIndices().length > 0) {
				this.getView().byId("deleteBtn").setEnabled(true);
				this.getView().byId("reactBtn").setEnabled(true);
				this.getView().byId("createBtn").setEnabled(false);
			} else {
				this.getView().byId("deleteBtn").setEnabled(false);
				this.getView().byId("reactBtn").setEnabled(false);
				this.getView().byId("createBtn").setEnabled(true);
			}
		},
		onHandleActionPress: function (oEvent) {
			var oRow = oEvent.getParameter("row");
			var oSelectItemData = oRow.getRowBindingContext().getObject();

			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/details", oSelectItemData);
			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/screenNavigationDetails", {
				displayScreen: "display",
				isImgEditable: false
			});
			// this.getOwnerComponent().getRouter().navTo("Detail");
			this.navTo("ImgMaster", "edit");
		},

		onTableItemPressed: function (oEvent){
			var oSelectItemData = oEvent.getParameter("rowBindingContext").getObject();

			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/details", oSelectItemData);
			this.getOwnerComponent().getModel("rowEditDetails").setProperty("/screenNavigationDetails", {
				displayScreen: "display",
				isImgEditable: false
			});
			// this.getOwnerComponent().getRouter().navTo("Detail");
			this.navTo("ImgMaster", "edit");
		},

		onSearch: function () {
			/* Search filter */
			var aSearchFilter = [];
			var aColumns = this.getView().byId("imgMenuTable").getColumns();
			aColumns.forEach(function (oColumn) {
				if (oColumn.getFilterProperty()) {
					aSearchFilter.push(new Filter({
						path: oColumn.getFilterProperty(),
						operator: FilterOperator.Contains,
						value1: this.byId("searchField").getValue()
					}));
				}
			}, this);

			var oSearchFilter = new Filter({
				filters: aSearchFilter,
				and: false // Use OR
			});

			this.tableSortFilter.addFilter("search", oSearchFilter);
		},

		onZoomOut: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal - 10;
			} else if (zVal % 10 < 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 - 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onZoomIn: function (oEvent) {
			var oSlider = this.getView().byId("idImgSlider"),
				zVal = oSlider.getValue(),
				newVal;
			if (zVal % 10 == 0) {
				newVal = zVal + 10;
			} else if (zVal % 10 >= 5) {
				newVal = Math.round(zVal / 10) * 10;
			} else {
				newVal = Math.round(zVal / 10) * 10 + 10;
			}
			this.getView().byId("idImgSlider").setValue(newVal);
			this.getView().byId("idImgSlider").fireLiveChange({
				value: newVal
			});
		},
		onLiveZoom: function (oEvent) {
			var iCurVal = oEvent.getParameter("value");
			var iStableScaleVal = 100;
			var fNextScale = iCurVal / iStableScaleVal;
			this.customTableZoomManager.setTableZoomRatio(this.getView().byId("imgMenuTable"), fNextScale);
		},

		onDeActRdBtn: function (oEvent) {
			var oSelectedIndex = oEvent.getParameter("selectedIndex"),
				nodeState,
				aFilter = [];
			switch (oSelectedIndex) {
			case 0:
			default:
				aFilter.push(new Filter("Flag", FilterOperator.EQ, true));
				aFilter.push(new Filter("Flag", FilterOperator.EQ, false));
				break;
			case 1:
				aFilter.push(new Filter("Flag", FilterOperator.EQ, false));
				break;
			case 2:
				aFilter.push(new Filter("Flag", FilterOperator.EQ, true));
				break;
			}
			// filter binding
			var oList = this.byId("imgMenuTable");
			var oBinding = oList.getBinding("rows");
			oBinding.filter(aFilter);
		},

		/* =========================================================== */
		/* UI logic				                                       */
		/* =========================================================== */

		initRowAction: function () {
			var editRow = new JSONModel();
			this.getOwnerComponent().setModel(editRow, "rowEditDetails");
			var fnPress = this.onHandleActionPress.bind(this);
			this.modes = [{
				key: "Navigation",
				text: "Navigation",
				handler: function () {
					var oTemplate = new sap.ui.table.RowAction({
						items: [
							new sap.ui.table.RowActionItem({
								type: "Navigation",
								press: fnPress,
								visible: true,
								icon: "sap-icon://slim-arrow-right"
							})
						]
					});
					return [1, oTemplate];
				}
			}];
			this.getView().setModel(new JSONModel({
				items: this.modes
			}), "modes");
			this.switchState("Navigation");
		},
		switchState: function (sKey) {
			var oTable = this.getView().byId("imgMenuTable");
			var iCount = 0;
			var oTemplate = oTable.getRowActionTemplate();
			if (oTemplate) {
				oTemplate.destroy();
				oTemplate = null;
			}

			for (var i = 0; i < this.modes.length; i++) {
				if (sKey == this.modes[i].key) {
					var aRes = this.modes[i].handler();
					iCount = aRes[0];
					oTemplate = aRes[1];
					break;
				}
			}

			oTable.setRowActionTemplate(oTemplate);
			oTable.setRowActionCount(iCount);
		},

		fnExcelPreview: function (oEvt) {
			var that = this;
			var oFileUploader = this.oView.byId("idFileUploader");
			var domRef = oFileUploader.getFocusDomRef();
			var file = oFileUploader._aXhr[0].file;
			var excelData = {};

			if (file && window.FileReader) {
				var reader = new FileReader();
				reader.onload = function (e) {

					var data = e.target.result;

					var workbook = XLSX.read(data, {
						type: 'binary'
					});

					var base64old = btoa(workbook);
					workbook.SheetNames.forEach(function (sheetName) {
						// Here is your object for every sheet in workbook
						excelData = XLSX.utils.sheet_to_row_object_array(workbook.Sheets[sheetName]);
						var xstring = oFileUploader.getProperty("value");
						var XL_row_object =
							XLSX.utils.sheet_to_row_object_array(
								workbook.Sheets[sheetName]);
						if (XL_row_object.length !== 0) {
							that.json_object = JSON.stringify(XL_row_object);
							that.getView().getModel('excelUploadModel').setProperty("/excelDataSet", that.json_object);
							that.fnPOSTExcel(xstring);
						}

						that.getView().getModel("uploadInfoModel").refresh();
					}.bind(this));

				}; //function on reader

				reader.onerror = function (ex) {
					console.log(ex);
				};
				reader.readAsBinaryString(file);

			}

		},
		fnPOSTExcel: function (fileName) {
			var oExcelData = JSON.parse(this.getView().getModel('excelUploadModel').getProperty("/excelDataSet"));
			for (var i = 0; i < oExcelData.length; i++) {
				var obj = oExcelData[i];
				var record = Object.assign({});
				// record["SerNo"] = obj["Component Item No."];
				record["ImgPath"] = obj["IMG Menu Path"];
				record["Mod"] = obj["Component"];
				record["Submodule"] = obj["Sub Component (L1)"];
				record["Submodule2"] = obj["Sub Component (L2)"];
				record["Submodule3"] = obj["Sub Component (L3)"];
				record["Submodule4"] = obj["Sub Component (L4)"];
				record["Submodule5"] = obj["Sub Component (L5)"];
				record["Category"] = obj["Categorization of IMG"];
				record["Sapsystem"] = obj["Leading SAP System"];
				record["Proresp"] = obj["Process Table Responsible"];
				record["Action"] = obj["Action during Rollouts"];
				record["Config"] = obj["How is the configuration to be done"];
				record["Rules"] = obj["Specify rules/instructions for creation"];
				record["Teamresp"] = obj["Team responsible for configuration"];
				this.getView().getModel().setUseBatch(false);
				this.getView().getModel().create("/zconfigSet", record, {
					success: jQuery.proxy(this._fnHandleSuccessUpload, this),
					error: jQuery.proxy(this._fnHandleErrorUpload, this)
				});
			}
			// this.getView().byId("uploadDialogSet").destroy();
		},
		_fnHandleSuccessUpload: function (oOdata) {
			this.oBusyDialog.close();
			this.fillConfigTable();
			sap.m.MessageToast.show("Configuration file Uploaded Successfully");
			window.open(window.document.URL, "_self");
		},
		_fnHandleErrorUpload: function (error) {
			this.oBusyDialog.close();
			sap.m.MessageToast.show(JSON.parse(error.responseText).error.message.value || "Error in Configuration file Upload");
			window.open(window.document.URL, "_self");
		},
		_getColumnConfig: function () {
			var aCols = [];

			// aCols.push({
			// 	label: 'Component Item No',
			// 	property: ['SerNo']
			// });

			aCols.push({
				label: 'IMG Menu Path',
				property: ['ImgPath']

			});

			aCols.push({
				label: 'Component',
				property: ['Mod']

			});

			aCols.push({
				label: 'Sub Component (L1)',
				property: ['Submodule']

			});
			aCols.push({
				label: 'Sub Component (L2)',
				property: ['Submodule2']

			});
			aCols.push({
				label: 'Sub Component (L3)',
				property: ['Submodule3']

			});
			aCols.push({
				label: 'Sub Component (L4)',
				property: ['Submodule4']

			});
			aCols.push({
				label: 'Sub Component (L5)',
				property: ['Submodule5']

			});

			aCols.push({
				label: 'Categorization of IMG',
				property: ['Category']

			});

			aCols.push({
				label: 'Leading SAP System',
				property: ['Sapsystem']

			});

			aCols.push({
				label: 'Process Table Responsible',
				property: ['Proresp']

			});
			aCols.push({
				label: 'Action during rollouts',
				property: ['Action']

			});
			aCols.push({
				label: 'How is the configuration to be done',
				property: ['Config']

			});
			aCols.push({
				label: 'Specify rules/instructions for creation',
				property: ['Rules']

			});
			aCols.push({
				label: 'Team responsible for configuration',
				property: ['Teamresp']

			});
			return aCols;
		},

		/* =========================================================== */
		/* Data processing                                             */
		/* =========================================================== */
		fillConfigTable: function () {
			let aModSelectedKey = this.byId("filterComboBox").getSelectedKey();
			let aProcessTableSelectedKey = this.byId("filterProcessTableComboBox").getSelectedKey();
			let oQueryParam = {
				Mod: aModSelectedKey,
				Proresp: aProcessTableSelectedKey
			}
			this.setBusy(true);
			return ImgMasterHelper.promiseGetAllImgMaster.call(this, oQueryParam).then(
				function (oData) {
					this.getView().getModel("detailModel").setProperty("/results", oData);
					var oConfigSet = {};

					// Reset
					for (const [key, value] of Object.entries(this.componentListRefMap)) {
						this.componentListRefMap[key].count = 0;
					}
					oData.forEach(function (oValue, index) {
						oConfigSet[oValue.ImgPath] = oValue;
						if (this.componentListRefMap[oValue.Mod]) {
							this.componentListRefMap[oValue.Mod].count = this.componentListRefMap[oValue.Mod].count + 1;
						}
					}.bind(this));
					this.getOwnerComponent().getModel("imgMasterModel").setProperty("/configSet", oConfigSet);
					this.getView().getModel("detailModel").refresh();
					this.setBusy(false);
					// Init TableSorterFilterPopup
					TableSortFilterPopup.setPopupTable(this, this.byId("imgMenuTable"));

				}.bind(this),
				function (oError) {
					this.setBusy(false);
				}.bind(this)
			)
		},
		fillComponentFilter: function () {
			let that = this;
			this.getService().getAllComponent().then(
				(aData) => {
					aData.forEach(function (oValue, index) {
						that.componentListRefMap[oValue.Comp] = oValue; //Ref
						that.componentListRefMap[oValue.Comp].count = 0;
					});
					that.getView().getModel("detailModel").setProperty("/componentList", aData);
				});
		},
		fillProcessTableFilter: function () {
			let that = this;
			this.getService().getAllProcessTable().then(
				(aData) => {
					let aNonDuplicatedData = aData.map(oItem => oItem.Proresp).filter(function (item, pos, arr) {
						return arr.indexOf(item) == pos;
					})
					that.getView().getModel("detailModel").setProperty("/BmsprocessList", aNonDuplicatedData);
				});
		},
		_checkForConflict: function () {
			var arrConflict = false;
			var selectedItems = this.getView().byId("imgMenuTable").getSelectedIndices();
			var nodeSet = this.getView().getModel("detailModel").getData().results;
			for (var i = 0; i < selectedItems.length; i++) {
				var ele = nodeSet[selectedItems[i]];
				if (ele.Flag === true) {
					arrConflict = true;
					break;
				}
			}
			return arrConflict;
		},
	});
});