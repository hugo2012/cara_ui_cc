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
	"../modules/TableZoomManager",
	"../modules/Base",

], function (Controller, JSONModel, Filter, FilterOperator, Fragment, MessageToast,
	Spreadsheet, Dialog, Button, TableSortFilterPopup, TableZoomManager, Base) {
	"use strict";
	

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.projectMaster.View", {
		tableSortFilter: TableSortFilterPopup,
		customTableZoomManager: new TableZoomManager(),
		onInit: function () {
			Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "RolloutProject");
			this.fillTemplateCb();
			this.fillLegalCb();
			this.tableRowAction.enableOnTable(this.byId("RolloutTable"), this.handleActionPress.bind(this));
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.componentListRefMap = {};
			this.fillTemplateCb();
			this.fillLegalCb();
			this.fillTable();
			this.byId("RolloutTable").removeSelectionInterval(0, 1000);
		},

		onRowSelectionChange: function (oEvent) {
			if (oEvent.getSource().getSelectedIndices().length > 0) {
				this.getView().byId("deleteBtn").setEnabled(true);
				this.getView().byId("createBtn").setEnabled(false);
			} else {
				this.getView().byId("deleteBtn").setEnabled(false);
				this.getView().byId("createBtn").setEnabled(true);
			}
		},
		onCreateBtnPress: function () {
			this.getOwnerComponent().setModel(new JSONModel({
				"selectedRolloutProject": null
			}), "maintainProjectTabModel");
			this.navTo("ProjectMaster", "edit", {
				mode: "create"
			});
		},
		onApproveDialogPress: function () {
			if (!this.oApproveDialog) {
				this.oApproveDialog = new Dialog({
					type: sap.m.DialogType.Message,
					title: "Confirm",
					content: new sap.m.Text({
						text: "Do you want to delete this record?"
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
		},
		onDeleteBtnPressed: function () {
			this.setBusy(true);
			var that = this;
			var aSelectedIndice = this.getView().byId("RolloutTable").getSelectedIndices();
			var aCurrentContext = this.getView().byId("RolloutTable").getBinding("rows").getAllCurrentContexts();
			var aStoredRawData = this.getView().getModel("RolloutProject").getProperty("/storedRawData");
			var aPromise = [];
			for (let iIndex of aSelectedIndice) {
				let sProjectId = aCurrentContext[iIndex].getObject().Projid;
				let aDeleteData = aStoredRawData.filter((oData) => sProjectId === oData.Projid);

				aPromise.push(Promise.all(aDeleteData.map((oDeleteData) => this.getService().deleteRolloutProject(oDeleteData)))
					.then(
						function (oData) {
							return {
								index: iIndex,
								response: oData
							};
						},
						function (oError) {
							return {
								index: iIndex,
								error: oError
							};
						}
					));
			}
			Promise.allSettled(aPromise).then((aResult) => {
				that.setBusy(false);
				that.fillTable();
				that.fillTemplateCb();
				that.fillLegalCb();
				that.getView().byId("RolloutTable").clearSelection();
				let aErrorMessage = [];
				let aSuccessMessage = [];
				aResult.forEach((oResult) => {
					if (oResult.value.error) {
						aErrorMessage.push(
							`Record ${oResult.value.index + 1}: ${that.getService().getErrorMessage(oResult.value.error) || 'Unknown error'}`);
					} else {
						aSuccessMessage.push(`Record ${oResult.value.index + 1}: Delete successful`);
					}
				});

				if (aPromise.length > 1) {
					if (aErrorMessage.length) {
						that.showMultileLineErrorMessageBox("Delete records fail", aErrorMessage);
					}
					if (aSuccessMessage.length) {
						that.showMultileLineSuccessMessageBox("Delete records success", aSuccessMessage);
					}
				} else if (aPromise.length === 1) {
					if (aErrorMessage.length) {
						sap.m.MessageBox.error(`Delete records fail: ${aErrorMessage[0]}`, {
							icon: sap.m.MessageBox.Icon.ERROR,
							title: "Error",
							initialFocus: null
						});
					}

					if (aSuccessMessage.length) {
						sap.m.MessageBox.success("Delete records success", {
							icon: sap.m.MessageBox.Icon.SUCCESS,
							title: "Success",
							initialFocus: null
						});
					}
				}

			});
		},

		onExportExcelBtnPress: function (oEvent) {

			var aCols, oSettings, oSheet, oTable;
			oTable = this.getView().byId('RolloutTable');
			aCols = this._getColumnConfig();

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
					fileName: "Maintain_Rollout_Projects_" + new Date(),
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
					fileName: "Maintain_Rollout_Projects_" + new Date(),
					worker: false
				}
			}

			oSheet = new Spreadsheet(oSettings);
			oSheet.build().finally(function () {
				oSheet.destroy();
			});

		},
		onUploadExcelBtnPress: function (oEvent) {
			var oJsonModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(oJsonModel, "excelUploadModel");
			var oView = this.getView();
			// create dialog lazily
			if (!this.byId("uploadDialogSet")) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "com.bgsw.Config_accelarator.Config_accelarator.view.fragment.ExcelUpload",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					oDialog.open();
				});
			} else {
				this.byId("uploadDialogSet").open();
			}
		},
		onCloseDialogBtnPress: function (oEvt) {
			this.byId("uploadDialogSet").destroy();

		},
		onExcelPreviewBtnPress: function (oEvt) {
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
						excelData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
							raw: false
						});
						if (excelData.length !== 0) {
							that.fnPOSTExcel(excelData);
						}

					}.bind(this));

				}; //function on reader

				reader.onerror = function (ex) {
					console.log(ex);
				};
				reader.readAsBinaryString(file);

			}

		},

		onComboBoxSelectionChange: function (oEvent) {
			this.byId("filterbar").fireFilterChange(oEvent);
		},
		onSearch: function (oEvent) {
			//this.byId("filterbar").fireFilterChange(oEvent);
			// build filter array
			var aFilter = [];
			var sQuery = oEvent.getParameter("newValue");
			if (sQuery) {
			aFilter.push(new Filter({
			    filters: [
			      new Filter({
			        path: 'Projid',
			        operator: FilterOperator.Contains,
			        value1: sQuery
			      }),
			      new Filter({
			        path: 'Wave',
			        operator: FilterOperator.Contains,
			        value1: sQuery
			      })
			    ],
			    and: false
			  }));
			}

			// filter binding
			var oList = this.getView().byId("RolloutTable");
			var oBinding = oList.getBinding("rows");
			oBinding.filter(aFilter);
		},
		onFilterBarFilterChange: function (oEvent) {
			// var aTableFilter = [];

			/* Module filter */
			var aLegalSelectedKey = this.byId("LegalComboBox").getSelectedKeys(),
				aTemplateSelectedKey = this.byId("TemplateComboBox").getSelectedKeys();
			var aLegalFilter = aLegalSelectedKey.map(function (sSelectedKey) {
					return new Filter({
						path: "Legal",
						operator: FilterOperator.Contains,
						value1: sSelectedKey
					});
				}),
				aTemplateFilter = aTemplateSelectedKey.map(function (sSelectedKey) {
					return new Filter({
						path: "Template",
						operator: FilterOperator.Contains,
						value1: sSelectedKey
					});
				});
			var oLegalFilter = new Filter({
					filters: aLegalFilter,
					and: false // Use OR
				}),
				oTemplateFilter = new Filter({
					filters: aTemplateFilter,
					and: false // Use OR
				});

			/* Search filter */
			var test = this.byId("searchField").getValue();
			var aSearchFilter = [];
			var aColumns = this.getView().byId("RolloutTable").getColumns();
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

			var aFilter = [];
			/* Sum up a filter*/
			if (aLegalFilter.length) {
				aFilter.push(oLegalFilter);
			}
			// aTableFilter.push(oSearchFilter);

			if (aTemplateFilter.length) {
				aFilter.push(oTemplateFilter);
			}

			var oHeaderFilter = new Filter({
				filters: aFilter,
				and: true
			});
			// aTableFilter.push(oSearchFilter);

			// this.byId("RolloutTable").getBinding("rows").filter([new Filter({
			// 	filters: aTableFilter,
			// 	and: true
			// })]);

			this.tableSortFilter.addFilter("search", oSearchFilter);
			this.tableSortFilter.addFilter("header", oHeaderFilter);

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
			this.customTableZoomManager.setTableZoomRatio(this.getView().byId("RolloutTable"), fNextScale);
		},

		handleActionPress: function (oEvent) {
			var oRow = oEvent.getParameter("row");
			var oSelectItemData = oRow.getRowBindingContext().getObject();

			this.navTo("ProjectMaster", "edit", {
				mode: "edit",
				projectid: oSelectItemData.Projid,
				country: oSelectItemData.Country
			});
		},

		onTableItemPressed: function (oEvent){
			var oSelectItemData = oEvent.getParameter("rowBindingContext").getObject();
			this.navTo("ProjectMaster", "edit", {
				mode: "edit",
				projectid: oSelectItemData.Projid,
				country: oSelectItemData.Country
			});
		},

		fillTable: function () {
			this.setBusy(true);
			this.getService().getAllRolloutProject().then(
				function (aData) {
					this.setBusy(false);
					// Remove duplicated projectId
					let aProcessedData = aData.filter(
						(obj, index) =>
						//aData.findIndex((item) => item.Projid === obj.Projid) === index
						aData.findIndex((item) => (item.Projid === obj.Projid)) === index
					);
					//convert dates to string for filtering purpose
					var dt, dd, mm, yyyy;
					for (let object of aProcessedData) {
						dt = object.Enddate;
						dd = dt? dt.getDate() : 0;
						mm = dt? (dt.getMonth() + 1) : 0;
						yyyy = dt? dt.getFullYear() : "0000";
						if (dd < 10) {
						    dd = '0' + dd;
						}
						if (mm < 10) {
						    mm = '0' + mm;
						}
						object.Enddate = dd + '/' + mm + '/' + yyyy;
						dt = object.Startdate;
						dd = dt? dt.getDate() : 0;
						mm = dt? (dt.getMonth() + 1) : 0;
						yyyy = dt? dt.getFullYear() : "0000";
						if (dd < 10) {
						    dd = '0' + dd;
						}
						if (mm < 10) {
						    mm = '0' + mm;
						}
						object.Startdate = dd + '/' + mm + '/' + yyyy;
					}
					this.getView().getModel("RolloutProject").setProperty("/results", aProcessedData);
					this.getView().getModel("RolloutProject").setProperty("/storedRawData", aData);

					TableSortFilterPopup.setPopupTable(this, this.byId("RolloutTable"));
				}.bind(this),
				function (oError) {
					this.setBusy(false);
				}.bind(this)
			);
		},
		fillTemplateCb: function () {
			this.getService().getAllProjectTemplate().then(
				function (aData) {
					this.getView().getModel("RolloutProject").setProperty("/TemplateList", aData);
					// aData.forEach(function (oValue, index) {
					// 	this.componentListRefMap[oValue.Comp] = oValue; //Ref
					// 	this.componentListRefMap[oValue.Comp].count = 0;
					// }.bind(this))
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillLegalCb: function () {
			this.getService().getAllLegal().then(
				function (aData) {
					// Remove duplicate by using field Legal
					let oLegalMap = {};
					let aLegalSet = aData.filter(function ({
						Legal
					}, pos) {
						if (!oLegalMap[Legal]) {
							oLegalMap[Legal] = true;
							return true;
						} else {
							oLegalMap[Legal] = true;
							return false;
						}
					})
					this.getView().getModel("RolloutProject").setProperty("/LegalList", aLegalSet);
					// aLegalSet.forEach(function (oValue, index) {
					// 	this.componentListRefMap[oValue.Comp] = oValue; //Ref
					// 	this.componentListRefMap[oValue.Comp].count = 0;
					// }.bind(this))
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		_fnHandleSuccessDelete: function (oOdata) {
			this.setBusy(false);
			this.fillTable();
			this.fillTemplateCb();
			this.fillLegalCb();
			sap.m.MessageBox.show("Record Deleted Successfully!", {
				icon: sap.m.MessageBox.Icon.SUCCESS,
				title: "Success"
			});
		},
		_fnHandleErrorDelete: function (error) {
			this.setBusy(false);
			sap.m.MessageBox.show("Error in Delete Operation", {
				icon: sap.m.MessageBox.Icon.ERROR,
				title: "Error"
			});
		},

		fnPOSTExcel: function (oExcelData) {
			this.setBusy(true);
			let that = this;
			let aPromise = [];
			let aErrorMessage = [];

			for (let i = 0; i < oExcelData.length; i++) {
				var obj = oExcelData[i];
				var record = Object.assign({});
				record["Projid"] = obj["Project Number"];
				record["GbId"] = obj["GB ID"];
				record["Legal"] = obj["Legal Entity"];
				record["Plant"] = obj["Plant"];
				record["Plantdesc"] = obj["Plant Description"];
				record["Cocode"] = obj["Company Code"];
				record["Country"] = obj["Country"];
				record["Template"] = obj["Rollout program"] || obj["Program"];
				record["Wave"] = obj["Wave Name"];
				record["Workstream"] = obj["Work Stream"];
				record["Shirtsize"] = obj["T-Shirt Size"];
				record["Srcsys"] = obj["Source System R/3"];
				record["Dessys"] = obj["Target System S/4"];
				record["Startdate"] = this._parseDateString(obj["Planned Project Start Date"]);
				record["Enddate"] = this._parseDateString(obj["Planned Project End Date"]);
				record["Projstatus"] = obj["Project Status"];

				if (!this.validateData(record, i, aErrorMessage)) {
					continue;
				}

				let oPromise = this.getService().createRolloutProject(record).then(
					function (oData) {
						return {
							index: i,
							response: oData
						};
					},
					function (oError) {
						return {
							index: i,
							error: oError
						};
					}
				);
				aPromise.push(oPromise);
			}
			Promise.allSettled(aPromise).then((aResult) => {
				that.setBusy(false);
				that.fillTable();
				that.fillTemplateCb();
				that.fillLegalCb();

				let aSuccessMessage = [];
				aResult.forEach((oResult) => {
					if (oResult.value.error) {
						aErrorMessage.push(
							`Record ${oResult.value.index + 1}: ${that.getService().getErrorMessage(oResult.value.error) || 'Unknown error'}`);
					} else {
						aSuccessMessage.push(`Record ${oResult.value.index + 1}: Create successful`);
					}
				});

				if (aErrorMessage.length) {
					aErrorMessage.sort();
					that.showMultileLineErrorMessageBox("Upload records fail", aErrorMessage);
				}
				if (aSuccessMessage.length) {
					aSuccessMessage.sort();
					that.showMultileLineSuccessMessageBox("Upload records success", aSuccessMessage);
				}
			});
			this.getView().byId("uploadDialogSet").destroy();
		},
		validateData: function (oData, iDataIndex, oErrorMessage) {
			let isValid = true;
			let sPropertyToCheck = ["Projid", "Template", "Legal", "Cocode", "GbId", "Plant"];
			for (let sProperty of sPropertyToCheck) {
				if (!oData[sProperty]) {
					isValid = false;
					oErrorMessage.push(`Record ${iDataIndex + 1}: Missing property ${sProperty}`);
					break;
				}
			}

			return isValid;
		},

		_parseDateString: function (sDateString) {
			const dateType1 = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "dd/MM/yyyy"
			});
			const dateType2 = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "dd.MM.yyyy"
			});

			const oDate = dateType1.parse(sDateString) || dateType2.parse(sDateString);
			if (oDate) {
				oDate.setHours(oDate.getHours() + 12);
			}

			return oDate;
		},

		_fnHandleSuccessUpload: function (oOdata) {
			this.setBusy(false);
			this.fillTableData();
			this.fillTemplateCb();
			this.fillLegalCb();
		},
		_fnHandleErrorUpload: function (error) {
			this.setBusy(false);
			sap.m.MessageBox.show(JSON.parse(error.responseText).error.message.value || "Error in Configuration file Upload", {
				icon: sap.m.MessageBox.Icon.ERROR,
				title: "Error"
			});
			window.open(window.document.URL, "_self");
		},
		_getColumnConfig: function () {
			var aCols = [];

			aCols.push({
				label: 'Project Number',
				property: ['Projid']
			});
			aCols.push({
				label: 'GB ID',
				property: ['GbId']
			});
			aCols.push({
				label: 'Legal Entity',
				property: ['Legal']
			});
			aCols.push({
				label: 'Plant',
				property: ['Plant']
			});
			aCols.push({
				label: 'Plant Description',
				property: ['Plantdesc']
			});
			aCols.push({
				label: 'Company Code',
				property: ['Cocode']
			});
			aCols.push({
				label: 'Country',
				property: ['Country']
			});
			aCols.push({
				label: 'Rollout program',
				property: ['Template']
			});
			aCols.push({
				label: 'Wave Name',
				property: ['Wave']
			});
			aCols.push({
				label: 'Work Stream',
				property: ['Workstream']
			});
			aCols.push({
				label: 'T-Shirt Size',
				property: ['Shirtsize']
			});
			aCols.push({
				label: 'Source System R/3',
				property: ['Srcsys']
			});
			aCols.push({
				label: 'Target System S/4',
				property: ['Dessys']
			});
			aCols.push({
				label: 'Planned Project Start Date',
				type: sap.ui.export.EdmType.Date,
				property: ['Startdate']
			});
			aCols.push({
				label: 'Planned Project End Date',
				type: sap.ui.export.EdmType.Date,
				property: ['Enddate']
			});
			aCols.push({
				label: 'Project Status',
				property: ['Projstatus']
			});
			return aCols;
		},
		onDateFilter: function(oEvent){
			debugger;
		},
		onLegalChage: function(oEvent){
			this.byId("TemplateComboBox").setEnabled(true);
		}
	});
});